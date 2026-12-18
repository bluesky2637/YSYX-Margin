const asm =
  /^\s*(?:[a-zA-Z_.$][\w.$]*:\s*)?(?:li|lw|sw|lui|auipc|lb|lbu|sb|lh|sh|addi?|sub|jalr?|beq|bne|ret|ebreak|csrr?w?|slli|srli|mv|j)\b/im
export function detect(text) {
  const s = text.slice(0, 10000)
  if (/\b(always_(?:ff|comb|latch)|logic\s*\[|endinterface|typedef\s+enum\s+logic|endpackage)\b/.test(s))
    return 'sv'
  if (
    /\b(endmodule|posedge|negedge|assign\s+\w+\s*=|wire\s+\w+|always\s*@|module\s+\w+\s*\()|\d+'[hbd][\da-fx]+/i.test(
      s,
    )
  )
    return 'verilog'
  if (/^\.PHONY:|^\w[\w-]*\s*[:?+]=|^[^\s:]+:.*\n\t|\$\(\w+\)/m.test(s)) return 'makefile'
  if (/^#!.*(?:ba)?sh\b|^\s*(?:export |echo |cd |sudo |git |make |gcc |clang )/m.test(s)) return 'bash'
  if (/^\s*(?:def\s+\w+\(|from\s+\w+\s+import\b|import\s+\w+|if __name__|print\()/m.test(s))
    return 'python'
  if (
    /std::|#include\s*<(?:iostream|vector|string)>|\btemplate\s*<|\b(?:cout|namespace|class)\s+\w|extern\s+"C"/.test(
      s,
    )
  )
    return 'cpp'
  if (asm.test(s) || /^\s*\.(?:text|section|globl|global)\b/m.test(s)) return 'riscv'
  if (
    /^\s*#\s*(?:define|include|ifn?def)|\b(?:u?int\d*_t|int|void|static|return|struct|char|unsigned|printf|volatile|if|for|while)\b.*[;({]|[\w\]]\s*=.*;/m.test(
      s,
    )
  )
    return 'c'
  return 'plain'
}
