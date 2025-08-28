// ==UserScript==
// @name         AI Studio <answer>标签精确朗读器 (v9.3 - 分割模式切换版)
// @namespace    http://tampermonkey.net/
// @version      1.0
// @description  实现对<answer>内容的分行或分句朗读、重复和导航。工作流化，状态管理。
// @author       Jooooody
// @match        https://aistudio.google.com/*
// @grant        none
// @run-at       document-idle
// ==/UserScript==

(function() {
    'use strict';

    // --- 用户配置区 ---
    // [新增] 分割模式: 'line' (按行) 或 'sentence' (按句子)
    // 'line': 适用于列表、代码或段落感强的内容。
    // 'sentence': 适用于流畅的叙事性长文，会自动合并换行符。
    const SPLIT_MODE = 'sentence'; // <--- 在这里切换 'line' 或 'sentence'

    const READ_BUTTON_SELECTOR = '[data-testid="select-bar-pronounce-action"]';
    const SHADOW_HOST_SELECTOR = 'doubao-ai-csui';
    const ACTIVATION_DELAY_MS = 200;

    // --- 快捷键定义 ---
    const START_SESSION_HOTKEY = 's';   // 开始/读首个单元
    const REPEAT_CURRENT_HOTKEY = 'r';  // 重复读当前单元
    const NEXT_LINE_HOTKEY = 'n';       // 读下一个单元

    // --- 审阅会话状态管理器 ---
    let readingSession = {
        node: null,
        units: [], // 从 'lines' 重命名为 'units' 以适应两种模式
        currentIndex: -1,
    };

    // robustActivateElement 函数保持不变
    async function robustActivateElement(element) {
        console.log(`[v9.3] 准备对元素进行健壮激活:`, element);
        const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));
        element.scrollIntoView({ behavior: 'smooth', block: 'center' });
        await sleep(50);
        const pointerProps = { bubbles: true, cancelable: true, view: window, composed: true };
        element.dispatchEvent(new PointerEvent('pointerdown', { ...pointerProps, pointerId: 1, isPrimary: true }));
        await sleep(20);
        element.dispatchEvent(new PointerEvent('pointerup', { ...pointerProps, pointerId: 1, isPrimary: true }));
        const mouseProps = { bubbles: true, cancelable: true, view: window };
        element.dispatchEvent(new MouseEvent('mousedown', mouseProps));
        await sleep(20);
        element.dispatchEvent(new MouseEvent('mouseup', mouseProps));
        element.dispatchEvent(new MouseEvent('click', mouseProps));
        if (typeof element.click === 'function') element.click();
        console.log('[v9.3] 所有激活序列已发送。');
    }

    // selectTextInContainer 函数保持不变
    function selectTextInContainer(container, textToFind) {
        textToFind = textToFind.trim();
        if (!textToFind) return false;
        const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT, null, false);
        const textNodes = [];
        let node;
        while(node = walker.nextNode()) { textNodes.push(node); }
        const fullText = textNodes.map(n => n.nodeValue).join('');
        const startIndex = fullText.indexOf(textToFind);
        if (startIndex === -1) {
            console.error("无法在DOM中找到文本", { find: textToFind, in: fullText });
            return false;
        }
        const endIndex = startIndex + textToFind.length;
        let charCount = 0, startNode = null, startOffset = -1, endNode = null, endOffset = -1;
        for (const textNode of textNodes) {
            const nodeLength = textNode.nodeValue.length;
            const newCharCount = charCount + nodeLength;
            if (startNode === null && newCharCount > startIndex) {
                startNode = textNode;
                startOffset = startIndex - charCount;
            }
            if (endNode === null && newCharCount >= endIndex) {
                endNode = textNode;
                endOffset = endIndex - charCount;
                break;
            }
            charCount = newCharCount;
        }
        if (startNode && endNode) {
            const range = document.createRange();
            range.setStart(startNode, startOffset);
            range.setEnd(endNode, endOffset);
            const selection = window.getSelection();
            selection.removeAllRanges();
            selection.addRange(range);
            return true;
        }
        return false;
    }

    // findAndActivateReadButton 函数保持不变
    async function findAndActivateReadButton() {
        for (let i = 0; i < 20; i++) {
            let button = null;
            const shadowHost = document.querySelector(SHADOW_HOST_SELECTOR);
            if (shadowHost && shadowHost.shadowRoot) {
                button = shadowHost.shadowRoot.querySelector(READ_BUTTON_SELECTOR);
            } else {
                button = document.querySelector(READ_BUTTON_SELECTOR);
            }
            if (button) {
                await robustActivateElement(button);
                return true;
            }
            await new Promise(resolve => setTimeout(resolve, 100));
        }
        console.error('超时：未能找到朗读按钮。');
        alert('未能找到朗读按钮，请检查脚本中的选择器配置。');
        return false;
    }

    async function selectAndReadCurrentUnit() {
        if (readingSession.currentIndex < 0 || readingSession.currentIndex >= readingSession.units.length) {
            console.error("无效的单元索引:", readingSession.currentIndex);
            return;
        }

        const textToSelect = readingSession.units[readingSession.currentIndex];
        console.log(`[会话] 准备朗读单元 ${readingSession.currentIndex + 1}/${readingSession.units.length}: "${textToSelect.substring(0, 70)}..."`);

        if (selectTextInContainer(readingSession.node, textToSelect)) {
            await new Promise(resolve => setTimeout(resolve, ACTIVATION_DELAY_MS));
            await findAndActivateReadButton();
        } else {
            alert(`错误：无法在回答中定位并选中单元 ${readingSession.currentIndex + 1}。可能是因为文本内容不唯一或DOM结构变化。`);
        }
    }

    function startNewReadingSession() {
        const allModelTurns = document.querySelectorAll('div.chat-turn-container.model');
        if (allModelTurns.length === 0) return alert('错误：页面上没有找到AI的回答容器。');

        const latestTurnContainer = allModelTurns[allModelTurns.length - 1];
        const latestResponseNode = latestTurnContainer.querySelector('ms-cmark-node');

        if (!latestResponseNode) return alert('错误：在最新的AI回答中没有找到内容节点 (ms-cmark-node)。');

        if (readingSession.node === latestResponseNode) {
            console.log("[会话] 已在当前回答的会话中，将朗读第一个单元。");
            readingSession.currentIndex = 0;
            selectAndReadCurrentUnit();
            return;
        }

        const fullText = latestResponseNode.innerText || "";
        const match = fullText.match(/<answer>([\s\S]*?)<\/answer>/i);
        if (!match || !match[1]) return alert('在最新的回答中没有找到 <answer>...</answer> 标签。');

        const content = match[1].trim();
        if (!content) return alert('<answer>标签内没有可朗读的文字。');

        // [v9.3 核心修改] 根据 SPLIT_MODE 决定分割方式
        let units = [];
        if (SPLIT_MODE === 'sentence') {
            console.log("[会话] 按 'sentence' 模式分割文本。");
            const normalizedContent = content.replace(/\n/g, ' ').trim(); // 合并换行符
            // 使用正向后行断言进行分割，保留句末标点。支持中英文标点。
            const sentenceTerminators = /(?<=[.?!。？！])\s+/;
            units = normalizedContent.split(sentenceTerminators)
                .map(p => p.trim())
                .filter(p => p.length > 0);
        } else { // 'line' 模式或默认
            console.log("[会话] 按 'line' 模式分割文本。");
            units = content.split(/\n/)
                .map(p => p.trim())
                .filter(p => p.length > 0);
        }

        if (units.length === 0) return alert('在<answer>标签内未能分割出任何有效文本单元。');

        console.log(`[会话] 新建成功！共找到 ${units.length} 个文本单元。`);
        readingSession = {
            node: latestResponseNode,
            units: units,
            currentIndex: 0,
        };

        selectAndReadCurrentUnit();
    }

    function repeatCurrentUnit() {
        if (readingSession.currentIndex === -1) {
            return alert('请先按“启动”快捷键开始一个新的审阅会话。');
        }
        selectAndReadCurrentUnit();
    }

    function advanceToNextUnit() {
        if (readingSession.currentIndex === -1) {
            return alert('请先按“启动”快捷键开始一个新的审阅会话。');
        }
        if (readingSession.currentIndex >= readingSession.units.length - 1) {
            return alert('已是最后一个单元。');
        }
        readingSession.currentIndex++;
        selectAndReadCurrentUnit();
    }

    document.addEventListener('keydown', function(e) {
        if (e.target.isContentEditable || e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') {
            return;
        }
        if (e.ctrlKey && e.altKey) {
            e.preventDefault();
            switch (e.key.toLowerCase()) {
                case START_SESSION_HOTKEY:
                    startNewReadingSession();
                    break;
                case REPEAT_CURRENT_HOTKEY:
                    repeatCurrentUnit();
                    break;
                case NEXT_LINE_HOTKEY:
                    advanceToNextUnit();
                    break;
            }
        }
    });

    console.log('AI Studio <answer>标签精确朗读器 (v9.3 - 分割模式切换版) 已加载。');
    console.log(`当前模式: ${SPLIT_MODE}`);
    console.log('快捷键: Ctrl+Alt+S (开始/首单元), Ctrl+Alt+R (重复当前), Ctrl+Alt+N (下一单元)');

})();