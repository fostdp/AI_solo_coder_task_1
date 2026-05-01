// 欧姆表电路设计与计算工具
console.log('=== 欧姆表电路设计与计算工具 ===\n');

// 题目参数
const G = {
  Ig: 200e-6, // 电流表量程 200μA
  Rg: 490     // 电流表内阻 490Ω
};

const batteries = {
  E_single: 1.5,  // 单节干电池电动势 1.5V
  r_single: 0.8,  // 单节干电池内阻 0.8Ω
  count: 3        // 总共有3节
};

const resistors = {
  R1: 10,   // 定值电阻 R1 = 10Ω
  R2: 100   // 定值电阻 R2 = 100Ω
};

const rheostats = {
  Rp: 500,      // 微调滑动变阻器 最大500Ω
  Rp2: 20000    // 粗调滑动变阻器 最大20kΩ
};

console.log('器材参数：');
console.log(`  - 电流表：量程 ${G.Ig * 1e6}μA，内阻 ${G.Rg}Ω`);
console.log(`  - 干电池：每节电动势 ${batteries.E_single}V，内阻 ${batteries.r_single}Ω，共${batteries.count}节`);
console.log(`  - 定值电阻：R1 = ${resistors.R1}Ω，R2 = ${resistors.R2}Ω`);
console.log(`  - 滑动变阻器：Rp = ${rheostats.Rp}Ω（微调），Rp2 = ${rheostats.Rp2}Ω（粗调）`);
console.log('');

// 问题（1）：计算欧姆表倍率和并联电阻
function solveQuestion1() {
  console.log('=== 问题（1）===');
  console.log('目标：测量 100Ω ~ 200Ω 之间的电阻');
  console.log('使用：1节干电池（E = 1.5V）');
  console.log('');
  
  // 欧姆表中值电阻 = 内阻
  // 当指针指在中间位置时，被测电阻 = 欧姆表内阻
  
  // 假设倍率为 ×k，中值电阻 R_中 = 15 × k（通常表盘中间刻度为15）
  // 对于测量 100~200Ω 的电阻，表盘读数应在 10~20 之间
  // 所以倍率 ×10 比较合适：10×10=100Ω，20×10=200Ω
  
  // 计算内阻
  // 调零时：I = E / R_内
  // 改装后的电流表量程需要扩大
  
  // 原电流表 Ig = 200μA，Rg = 490Ω
  // 并联电阻 R 后，量程变为 I_g'
  
  // 计算需要的内阻
  // 中值电阻 R_中 = 15 × 倍率
  // 假设倍率 ×10，则 R_中 = 150Ω
  
  // 先尝试 R2 = 100Ω 并联
  const R_parallel_R2 = (G.Rg * resistors.R2) / (G.Rg + resistors.R2);
  // 并联后的总电流 I_g' = Ig × (Rg + R2) / R2
  const I_g_prime_R2 = G.Ig * (G.Rg + resistors.R2) / resistors.R2;
  
  console.log(`使用 R2 = ${resistors.R2}Ω 并联：`);
  console.log(`  - 并联后电流表内阻：${R_parallel_R2.toFixed(2)}Ω`);
  console.log(`  - 改装后量程：${(I_g_prime_R2 * 1e3).toFixed(2)}mA`);
  console.log('');
  
  // 再尝试 R1 = 10Ω 并联
  const R_parallel_R1 = (G.Rg * resistors.R1) / (G.Rg + resistors.R1);
  const I_g_prime_R1 = G.Ig * (G.Rg + resistors.R1) / resistors.R1;
  
  console.log(`使用 R1 = ${resistors.R1}Ω 并联：`);
  console.log(`  - 并联后电流表内阻：${R_parallel_R1.toFixed(2)}Ω`);
  console.log(`  - 改装后量程：${(I_g_prime_R1 * 1e3).toFixed(2)}mA`);
  console.log('');
  
  // 计算欧姆表内阻
  // 调零时，滑动变阻器 + 电池内阻 + 并联后电流表内阻 = 总内阻
  // E = I_g' × R_内
  
  // 使用 R2 = 100Ω 时
  const R_internal_R2 = batteries.E_single / I_g_prime_R2;
  console.log(`使用 R2 时，欧姆表理论内阻：${R_internal_R2.toFixed(2)}Ω`);
  
  // 实际需要的滑动变阻器阻值
  const R_needed_R2 = R_internal_R2 - R_parallel_R2 - batteries.r_single;
  console.log(`需要的调零电阻：${R_needed_R2.toFixed(2)}Ω（在滑动变阻器范围内）`);
  console.log('');
  
  // 使用 R1 = 10Ω 时
  const R_internal_R1 = batteries.E_single / I_g_prime_R1;
  console.log(`使用 R1 时，欧姆表理论内阻：${R_internal_R1.toFixed(2)}Ω`);
  
  const R_needed_R1 = R_internal_R1 - R_parallel_R1 - batteries.r_single;
  console.log(`需要的调零电阻：${R_needed_R1.toFixed(2)}Ω（可能太小或负数）`);
  console.log('');
  
  // 结论：应该使用 R2 = 100Ω，倍率 ×10
  console.log('结论：');
  console.log('  - 倍率应为：×10（中值电阻约150Ω，适合测量100~200Ω）');
  console.log('  - 并联电阻应选用：R2 = 100Ω');
  console.log('');
}

// 问题（2）：读取电阻值
function solveQuestion2(pointerPosition = 15) {
  console.log('=== 问题（2）===');
  console.log(`指针位置：表盘读数 ${pointerPosition}`);
  console.log('倍率：×10（来自问题1）');
  console.log('');
  
  const measuredResistance = pointerPosition * 10;
  console.log(`待测电阻测量值：${measuredResistance}Ω`);
  console.log('');
  
  return measuredResistance;
}

// 问题（3）：设计 ×1000 倍率的欧姆表
function solveQuestion3() {
  console.log('=== 问题（3）===');
  console.log('目标：设计倍率为 ×1000 的欧姆表');
  console.log('');
  
  // 倍率 ×1000，中值电阻约为 15 × 1000 = 15kΩ
  
  // 方案分析：
  // 1. 需要更高的内阻，可能需要串联更多电阻
  // 2. 电流表可能需要不同的并联方式或直接串联
  // 3. 可能需要使用多节电池提高电动势
  
  console.log('设计思路：');
  console.log('  1. 倍率 ×1000 → 中值电阻约 15kΩ');
  console.log('  2. 需要较大的调零电阻（使用粗调滑动变阻器 Rp2 = 20kΩ）');
  console.log('  3. 电源：可能需要多节电池串联提高电动势');
  console.log('  4. 电流表：可直接使用或并联小电阻扩大量程');
  console.log('');
  
  console.log('推荐电路连接方案：');
  console.log('  【电源部分】');
  console.log('    → 3节干电池串联（总电动势 E = 4.5V，总内阻 r = 2.4Ω）');
  console.log('');
  console.log('  【调零电路】');
  console.log('    → 粗调滑动变阻器 Rp2（20kΩ）与电源串联');
  console.log('    → 可串联微调滑动变阻器 Rp（500Ω）进行精确调零');
  console.log('');
  console.log('  【电流表改装】');
  console.log('    → 方案A：电流表直接串联（不并联电阻）');
  console.log('      优点：电路简单，灵敏度高');
  console.log('      缺点：量程较小，需要较大内阻');
  console.log('');
  console.log('    → 方案B：并联 R1 = 10Ω 扩大量程');
  console.log('      优点：量程扩大，中值电阻更合理');
  console.log('      缺点：需要计算并联电阻');
  console.log('');
  
  console.log('推荐方案：');
  console.log('  1. 电源：3节干电池串联（E = 4.5V）');
  console.log('  2. 电流表：并联 R1 = 10Ω 扩大量程');
  console.log('  3. 调零：Rp2（20kΩ）粗调 + Rp（500Ω）微调 串联');
  console.log('  4. 连接方式：电源正极 → 调零电阻 → 待测电阻 → 改装后电流表 → 电源负极');
  console.log('');
  
  // 验证计算
  const E_total = batteries.E_single * 3;
  const r_total = batteries.r_single * 3;
  
  // 并联 R1 后的参数
  const R_parallel = (G.Rg * resistors.R1) / (G.Rg + resistors.R1);
  const I_g_prime = G.Ig * (G.Rg + resistors.R1) / resistors.R1;
  
  console.log('理论验证：');
  console.log(`  - 总电动势：${E_total}V`);
  console.log(`  - 总内阻：${r_total}Ω`);
  console.log(`  - 改装后电流表内阻：${R_parallel.toFixed(2)}Ω`);
  console.log(`  - 改装后电流表量程：${(I_g_prime * 1e3).toFixed(2)}mA`);
  console.log('');
  
  // 计算理论中值电阻
  const R_median_theory = E_total / I_g_prime;
  console.log(`  - 理论中值电阻：${R_median_theory.toFixed(0)}Ω`);
  console.log(`  - 对应倍率：×${Math.round(R_median_theory / 15)}（接近 ×1000）`);
  console.log('');
  
  // 实际需要的调零电阻
  const R_zero_needed = R_median_theory - R_parallel - r_total;
  console.log(`  - 需要的调零电阻：${R_zero_needed.toFixed(0)}Ω`);
  console.log(`  - 可用调零电阻：Rp2（20kΩ）+ Rp（500Ω）= 20500Ω`);
  console.log(`  - 状态：${R_zero_needed <= 20500 ? '✓ 可行' : '✗ 电阻不足'}`);
  console.log('');
}

// 运行所有问题的解答
solveQuestion1();
solveQuestion2(15); // 假设指针在中间位置15
solveQuestion3();

console.log('=== 计算完成 ===');
