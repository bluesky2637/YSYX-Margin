import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { detect } from './detect.js'
test('language identification', () => {
  for (const [expected, text] of Object.entries({
    c: 'uint32_t r = 32;',
    cpp: 'std::cout << val;',
    sv: 'always_ff @(posedge clk)',
    verilog: "assign a = 8'h08;",
    riscv: 'addi a0, zero, 1',
    makefile: 'all:\n\t@echo hi',
    bash: '#!/bin/bash',
    python: 'def fun(x):',
    plain: '设备与输入输出',
  }))
    assert.equal(detect(text), expected)
})
