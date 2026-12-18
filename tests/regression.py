"""Run the current browser scenarios in independent disposable profiles."""
import argparse
import concurrent.futures
import os
from pathlib import Path
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[1]
CASES = """
    CURSOR741 TYPING732 TABS731 JOURNEY731 EDGES731 EDGES731+TOUCH52 WS55 DRAFT723 RECALL WRITEINK6 TIMELINE
    MIX61+TOUCH52 DICT71 POPUP721+TOUCH52 KEYS72 POP725 EMPTY724 DELETE728 PAGE728
    NAMED724 STYLES46 READ725 AUTOFOLD722 FLOW726 WRITEEDGE6 CARD727 GUIDE727
    HTML727 MD727 MD726 PREF726 TASK726 POPUP721 RICH7 DOUBLE61+BOTH61+CANVAS61
    CAM46 PREF723 PREF729 SPACE727 DOCK730 DOCK730+TOUCH52 RACE729 NAV729 CLOSED591 WRITING6
    isolated-WRITING6 isolated-AUTOFOLD722 OCCURRENCE ERASE47 QUOTES ADDON48
""".split()
LECTURE = ['isolated-REAL727', 'isolated-READ725']
FLAGS = {key for case in CASES + LECTURE for key in case.split('-')[-1].split('+')}


def run(case):
    env = os.environ.copy()
    for key in FLAGS | {'ARCHIVE_TESTS', 'D5_HTML', 'D5_CSS', 'QA_SCREEN', 'CHECK_UI'}:
        env.pop(key, None)
    if case in LECTURE:
        for key in ('D5_HTML', 'D5_CSS'):
            env[key] = str(Path(os.environ[key]).resolve())
    env.update({key: '1' for key in case.split('-')[-1].split('+')})
    script = 'isolated.py' if case.startswith('isolated-') else 'browser.py'
    with tempfile.TemporaryDirectory() as tmp:
        env.update(TEMP=tmp, TMP=tmp, TMPDIR=tmp)
        try:
            result = subprocess.run(
                [sys.executable, '-u', 'tests/' + script], cwd=ROOT, env=env,
                encoding='utf-8', errors='replace', stdout=subprocess.PIPE,
                stderr=subprocess.STDOUT, timeout=180,
            )
        except subprocess.TimeoutExpired:
            return case, 'Timed out'
    if result.returncode or 'Page error' in result.stdout:
        return case, result.stdout[-2200:] or 'No output'
    return case, None


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('scenarios', nargs='*')
    parser.add_argument('--jobs', type=int, default=2)
    args = parser.parse_args()
    if not (ROOT / 'dist/YSYX-Margin/margin.js').is_file():
        parser.error('Run npm run build first.')
    has_copy = all(os.getenv(k) and Path(os.environ[k]).is_file() for k in ('D5_HTML', 'D5_CSS'))
    cases = args.scenarios or CASES + (LECTURE if has_copy else [])
    for case in cases:
        if case not in CASES + LECTURE:
            parser.error('Unknown test ' + case)
        if case in LECTURE and not has_copy:
            parser.error('Lecture tests require D5_HTML and D5_CSS')
    if not args.scenarios and not has_copy:
        print('No local D5 copy supplied. Skipping', *LECTURE)
    failed = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=args.jobs) as pool:
        jobs = [pool.submit(run, case) for case in cases]
        for job in concurrent.futures.as_completed(jobs):
            case, error = job.result()
            if error:
                failed.append(case)
                print('FAIL', case, error, sep='\n', flush=True)
            else:
                print('PASS', case, flush=True)
    print(len(cases) - len(failed), '/', len(cases), 'passed')
    if failed:
        print('Failed scenarios', *failed)
        sys.exit(1)


if __name__ == '__main__':
    main()
