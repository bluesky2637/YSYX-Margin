// The cursor marker belongs to the template and is never stored in a note.
const keywords = {
  c: 'printf sprintf snprintf fprintf puts putchar getchar scanf malloc calloc realloc free memcpy memmove memset memcmp strlen strcpy strcat strcmp sizeof typedef struct enum union static const volatile return void signed unsigned int bool char float double long short if else switch case default break continue for while do inline extern NULL true false uint8_t uint16_t uint32_t uint64_t int8_t int16_t int32_t int64_t uintptr_t size_t assert include define ifdef endif',
  cpp: 'class namespace public private protected template typename nullptr constexpr static_cast using std string vector array cout cin endl auto virtual override new delete',
  verilog:
    'always assign begin end endmodule module posedge negedge initial input output inout wire reg parameter localparam generate endgenerate genvar integer case endcase default if else for function endfunction task endtask signed unsigned or',
  sv: 'always_ff always_comb always_latch logic typedef enum struct interface endinterface unique priority automatic bit int',
  riscv:
    'addi add sub lui auipc lw sw lb lbu sb lh lhu sh bne beq blt bge bgeu bltu jal jalr slli srli srai andi ori xori slti sltiu ebreak ecall ret li mv nop call',
  python:
    'print return range import from def if else elif while for class True False None break continue',
}
const snippets = {
  c: {
    printf: 'printf("¦");',
    if: 'if (¦) {\n    \n}',
    for: 'for (int i = 0; i < ¦; ++i) {\n    \n}',
    while: 'while (¦) {\n    \n}',
    switch: 'switch (¦) {\n    default: break;\n}',
    include: 'include <¦>',
  },
  verilog: {
    module: 'module ¦ (\n);\n\nendmodule',
    always: 'always @(posedge clk) begin\n    ¦\nend',
    assign: 'assign ¦ = ;',
    case: 'case (¦)\n    default: ;\nendcase',
  },
  sv: {
    always_ff: 'always_ff @(posedge clk) begin\n    ¦\nend',
    always_comb: 'always_comb begin\n    ¦\nend',
  },
}
const groups = {
  auto: ['c', 'verilog', 'sv', 'cpp', 'riscv'],
  cpp: ['c', 'cpp'],
  sv: ['verilog', 'sv'],
}
export function choices(text, pos, lang, explicit = false) {
  if (
    lang === 'plain' ||
    text.length > 80000 ||
    (!Object.hasOwn(groups, lang) && !Object.hasOwn(keywords, lang))
  )
    return []
  const before = text.slice(0, pos),
    line = before.slice(before.lastIndexOf('\n') + 1)
  const prefix = line.slice(-96).match(/[A-Za-z_]\w*$/)?.[0] || ''
  if (prefix.length > 64) return []
  if (!explicit && (prefix.length < 2 || /\w/.test(text[pos] || ''))) return []
  if (!explicit && (/\/\//.test(line) || line.split(/(?<!\\)"/).length % 2 === 0)) return []
  const start = pos - prefix.length
  const tail = explicit && prefix ? text.slice(pos).match(/^\w*/)[0] : ''
  const end = pos + tail.length
  const list = [],
    seen = new Set()
  const add = (label, insert, rank) => {
    if (!label.startsWith(prefix) || seen.has(label) || insert === prefix + tail) return
    seen.add(label)
    const padded = insert.replaceAll('\n', '\n' + line.match(/^\s*/)[0])
    const cursor = padded.indexOf('¦')
    list.push({
      label,
      insert: padded.replace('¦', ''),
      start,
      end,
      rank,
      caret: start + (cursor < 0 ? padded.length : cursor),
    })
  }
  const langs = groups[lang] || [lang]
  for (const id of langs) {
    for (const k of keywords[id].split(' ')) {
      add(k, k, 2)
      const template = snippets[id]?.[k]
      if (template && !/^\s*[(<]/.test(text.slice(end)))
        add(k + ' …', template, k === prefix ? 0 : 2)
    }
  }
  if (prefix)
    for (const word of (text.slice(0, start) + ' ' + text.slice(end)).match(
      /[A-Za-z_]\w{1,63}\b/g,
    ) || [])
      add(word, word, 1)
  return list.sort((a, b) => a.rank - b.rank).slice(0, 5)
}
