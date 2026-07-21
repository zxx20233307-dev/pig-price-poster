/* ============================================================
   posterEngine.js
   海报渲染引擎
   职责：
   1. 接收 priceManager 提供的最新数据（分类、标题、底部信息）
   2. 调用 posterTemplate 拼出 HTML 字符串
   3. 把 HTML 写入右侧预览容器（#posterCanvas），实现"改价格 -> 海报实时刷新"
   ============================================================ */

const PosterEngine = (function () {
  let containerEl = null;

  /**
   * 初始化：绑定海报要渲染到的 DOM 容器
   */
  function init(container) {
    containerEl = container;
  }

  /**
   * 重新渲染整张海报（每次价格修改后调用）
   */
  function render() {
    if (!containerEl) {
      console.warn('PosterEngine 尚未初始化容器');
      return;
    }
    const categories = PriceManager.getAllCategories();
    const meta = PriceManager.getPosterMeta();
    const footer = PriceManager.getFooter();
    containerEl.innerHTML = PosterTemplate.buildPosterHTML(categories, meta, footer);
  }

  return {
    init,
    render
  };
})();
