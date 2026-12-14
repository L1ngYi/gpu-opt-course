# GPU Kernel 优化课程 · 课程站

<https://l1ngyi.github.io/gpu-opt-course/>

从一段能跑通的矩阵乘开始，逐轮修改 GPU kernel，用性能数据和指令分析解释每一次变化。
每一讲围绕一个主线算子，按「写代码 → 测性能与精度 → NCU profile → 诊断 → 记录」的循环
一轮轮优化，所有结论都有可复现的实测。

| | |
|---|---|
| [课程大纲](https://l1ngyi.github.io/gpu-opt-course/syllabus.html) | 九讲安排与 45 个优化点 |
| [第 1 讲 · SGEMM 从零优化](https://l1ngyi.github.io/gpu-opt-course/lecture-1-sgemm.html) | 4096³ FP32 SGEMM（A100），六轮迭代从 1.5% 到 83.5% 峰值 |
| [第 2 讲 · 让搬运和计算重叠](https://l1ngyi.github.io/gpu-opt-course/lecture-2-tensorcore.html) | 双缓冲、cp.async 与 Tensor Core，HGEMM 到 149 TFLOPS |

**这个仓库里的 HTML 是生成的，不要直接改。** 讲稿与生成器在另一个仓库里维护，
改动请到那边提，这边由发布脚本整体覆盖。
