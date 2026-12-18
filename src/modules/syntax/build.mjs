// Concatenate only selected local grammars. No DOM scanner or runtime loading.
import fs from 'node:fs'
import { createRequire } from 'node:module'
const require = createRequire(import.meta.url)
export default {
  name: 'local-prism',
  setup(build) {
    build.onResolve({ filter: /^ysyx-prism$/ }, () => ({ path: 'bundle', namespace: 'grammar' }))
    build.onLoad({ filter: /.*/, namespace: 'grammar' }, () => {
      const source = ['core', 'clike', 'c', 'cpp', 'verilog', 'makefile', 'bash', 'python']
        .map((k) => fs.readFileSync(require.resolve('prismjs/components/prism-' + k + '.js'), 'utf8'))
        .join('\n;\n')
      return {
        contents:
          'const engine=(function(window,document,global,module,self,WorkerGlobalScope){' +
          source +
          '\nreturn Prism;})(); export default engine;',
      }
    })
  },
}
