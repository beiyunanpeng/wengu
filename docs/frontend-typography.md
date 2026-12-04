# 排版规范表（P8-4 D21=A）

全站字号与控件尺寸的**唯一真源**。新增/修改 UI 时先查本表；改 theme 档位、大字档倍率、
绝对 px 普查、size= 分布断言须同步改 `wengu-web/tests/presentation.test.ts` 与
`wengu-web/tests/typography.test.ts`。

## 一、基准字号（`theme.fontSizes`，一处生效全站）

各档值统一为 **`calc(<px> * var(--mantine-scale))`**（下表列正常档 px）：正常档 scale=1 时
逐档等于下表数值，大字档整体 ×1.25——自定义档不会自动吃 scale，必须显式 calc（P8-31，§7 第 39 条）。

| 档位 | 正常档值 | 用途 |
|---|---|---|
| `md` | 18px | **题干**（题目原文渲染处一律显式 `size="md"`） |
| `lg` | 20px | 背诵条目、较大标题 |
| `sm` | 16px | **正文基准**（Mantine `Text` 默认 sm） |
| `sub` | 14px | **说明/提示**（到期、任务说明、coverage 提示、错误/警告文案） |
| `xs` | 13px | **元信息**（时间戳、序号「第 N 题」、分隔注释、纯装饰）；**徽标 Badge 也走 xs** |
| `xl` | 24px | 大标题（一般用 `Title` 的 `order` 层级，不用手写字号） |

## 二、控件尺寸

- 按钮主操作（看答案/看词卡/开始默写/自评/删除/打印/回录/编辑/停用启用/字号开关）：
  **`size="compact-sm"`**；**主操作禁 `compact-xs`**。
- 非交互/次要切换（展开/收起预览、取消/关闭浮层）可保留 `compact-xs`。
- 标题层级：用 `Title order={1..6}`，不手写字号；只有确实需要与 order 解耦时才用 `size="lg"/"xl"`。

## 三、绝对 px 禁令

- 屏显域**禁止** `fontSize: <数字>` 绝对 px；需要定尺寸走 `rem`（随 `--mantine-scale` 缩放，
  大字档下等比放大）。守卫：`typography.test.ts` 的「屏显 fontSize 绝对 px 普查 == 0」。
- **打印域豁免**：`PrintMistakesPage.tsx` 与 `print.css` 是打印排版，允许绝对 px，随打印域改动、不在本守卫扫描面。

## 四、大字档

- 倍率纯函数 `resolveFontScale`（`lib/colorScheme.ts`）：normal = null（不产生覆盖）、
  large = 字面 **1.25**。改倍率必须同步 `presentation.test.ts` 的两条断言。
- **字号随 scale 的机制**：`theme.fontSizes` 每档写 `calc(<px> * var(--mantine-scale))`，
  `<html>` 上 `--mantine-scale` 变化时字号与间距/圆角一起放大。运行时判据（P8-31 CDP 探针）：
  大字档 Text 计算字号 = 正常档 × 1.25 每档逐项，正常档逐档 13/16/18/14/20/24px。
  静态守卫只锁形态（`typography.test.ts` 非裸 px + 含 `var(--mantine-scale)`），比值靠运行时测量。

## 五、关键提示禁 xs

- 承载关键信息的 `<Text size="xs">`（说明/提示/警告，即 `c="dimmed"`/`c="red"`/`c="orange"`）
  必须改 `size="sub"`；纯装饰元信息（时间戳/序号/数字单元格/图例）保留 xs。
- 禁止为凑分布数把关键提示留 xs。
