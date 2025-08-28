# AI Studio <answer>标签精确朗读器

这是一个为 [Tampermonkey](https://www.tampermonkey.net/) 设计的用户脚本，用于增强 [Google AI Studio](https://aistudio.google.com/) 的文本转语音（TTS）功能。它允许用户通过键盘快捷键，精确地控制对AI回答中由`<answer>`标签包裹内容的朗读。

脚本的核心功能是将会话内容分割成更小的单元（按行或按句子），然后逐个朗读，从而实现更精细的听读和审阅体验。

## ✨ 功能特性

- **分段朗读**: 将`<answer>`标签内的长文本自动分割成易于管理的单元。
- **两种分割模式**:
  - **句子模式 (`sentence`)**: 智能地按句末标点符号（如 `.` `?` `!` `。` `？` `！`）分割文本，适合流畅的叙事性内容。
  - **行模式 (`line`)**: 按换行符分割文本，非常适合列表、代码片段或格式化的段落。
- **完整的键盘控制**:
  - **开始会话 (`Ctrl+Alt+S`)**: 从最新的AI回答的第一个单元开始朗读。
  - **重复当前 (`Ctrl+Alt+R`)**: 重新朗读当前所在的单元。
  - **下一单元 (`Ctrl+Alt+N`)**: 前进并朗读下一个单元。
- **状态化会话**: 脚本会记住您在当前AI回答中的朗读位置。
- **智能禁用**: 当光标在输入框或文本域中时，快捷键会自动禁用，以防意外触发。

## 🚀 安装

1.  **安装豆包浏览器插件**: 此脚本依赖[豆包](https://www.doubao.com/tools)浏览器插件提供的朗读功能。请先从官方渠道安装豆包插件。
2.  **安装用户脚本管理器**: 您需要在浏览器中安装一个用户脚本管理器扩展。推荐使用 [**Tampermonkey**](https://www.tampermonkey.net/)，它支持 Chrome, Firefox, Edge, Safari 等主流浏览器。
3.  **安装此脚本**:
    - 打开 Tampermonkey 的管理面板。
    - 点击 "新建脚本" 按钮。
    - 将 `ai-studio-auditor.user.js` 文件的全部内容复制并粘贴到编辑器中。
    - 保存脚本。
4.  **完成**: 脚本现在已安装并会自动在 `https://aistudio.google.com/` 网站上运行。

## 💡 使用说明

1.  在 Google AI Studio 中与AI进行对话。
2.  当AI生成一个包含`<answer>`标签的回答后，您可以使用以下快捷键来控制朗读：
    - **`Ctrl+Alt+S`**: 开始朗读。脚本将自动选中并朗读第一个句子或第一行。
    - **`Ctrl+Alt+N`**: 朗读下一句或下一行。
    - **`Ctrl+Alt+R`**: 重复听刚刚朗读过的内容。

## 🛠️ 配置

您可以直接在 Tampermonkey 编辑器中修改脚本的源代码来进行个性化配置。

### 切换默认分割模式

要更改默认的文本分割方式，请找到以下这行代码：

```javascript
const SPLIT_MODE = 'sentence'; // <--- 在这里切换 'line' 或 'sentence'
```

将 `'sentence'` 修改为 `'line'` 即可将“按行分割”设为默认模式。

### 自定义快捷键

您可以修改快捷键绑定。找到以下常量定义并修改为您喜欢的按键：

```javascript
const START_SESSION_HOTKEY = 's';   // 开始/读首个单元
const REPEAT_CURRENT_HOTKEY = 'r';  // 重复读当前单元
const NEXT_LINE_HOTKEY = 'n';       // 读下一个单元
```
*注意：组合键 `Ctrl+Alt` 是固定的，这里修改的是触发该功能的字母键。*
