/* ============================================================
   exportManager.js
   导出图片模块
   职责：
   1. 使用 html2canvas 把右侧海报预览区域（#posterSheet）绘制成图片
   2. 生成 PNG 文件并触发浏览器下载，方便用户直接发朋友圈/打印
   3. 导出过程中给用户按钮上的文字提示，避免重复点击
   ============================================================ */

const ExportManager = (function () {
  /**
   * 导出海报为 PNG 图片
   * @param {HTMLElement} targetEl 要截图的海报 DOM（通常是 #posterSheet）
   * @param {HTMLElement} buttonEl 触发导出的按钮（用于显示"导出中..."状态）
   */
  async function exportAsImage(targetEl, buttonEl) {
    if (!targetEl) {
      alert('未找到海报内容，无法导出');
      return;
    }
    if (typeof html2canvas === 'undefined') {
      alert('导出组件加载失败，请检查网络连接（html2canvas 未加载）');
      return;
    }

    const originalText = buttonEl ? buttonEl.textContent : '';
    if (buttonEl) {
      buttonEl.disabled = true;
      buttonEl.textContent = '正在生成图片…';
    }

    try {
      // scale: 2 提高清晰度，方便打印和朋友圈查看
      const canvas = await html2canvas(targetEl, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#ffffff'
      });

      const dataUrl = canvas.toDataURL('image/png');
      const link = document.createElement('a');
      const now = new Date();
      const pad = (n) => String(n).padStart(2, '0');
      const fileName = `猪肉报价海报_${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}_${pad(now.getHours())}${pad(now.getMinutes())}.png`;
      link.href = dataUrl;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      console.error('导出图片失败：', err);
      alert('导出图片失败，请重试');
    } finally {
      if (buttonEl) {
        buttonEl.disabled = false;
        buttonEl.textContent = originalText || '导出海报图片';
      }
    }
  }

  return {
    exportAsImage
  };
})();
