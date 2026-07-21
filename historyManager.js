/* ============================================================
   historyManager.js
   操作历史记录模块
   职责：
   1. 每次点击"保存价格"后，记录本次修改了哪些商品、旧价格、新价格、修改时间
   2. 历史记录保存在 localStorage 中，最多保留 MAX_RECORDS 条（防止无限增长）
   3. 提供获取历史列表、清空历史的方法，供 app.js 渲染"历史记录"弹层使用
   ============================================================ */

const HistoryManager = (function () {
  // 最多保留的历史批次条数
  const MAX_RECORDS = 50;

  /**
   * 格式化当前时间为 "2026-07-20 14:30" 这种易读格式
   */
  function formatTime(date) {
    const pad = (n) => String(n).padStart(2, '0');
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ` +
      `${pad(date.getHours())}:${pad(date.getMinutes())}`;
  }

  /**
   * 新增一条历史批次记录
   * changes: [{ key, name, oldPrice, newPrice }, ...]
   */
  function addRecord(changes) {
    if (!changes || changes.length === 0) return;
    const list = StorageManager.loadHistory();
    list.unshift({
      time: formatTime(new Date()),
      changes: changes
    });
    // 超出上限时，删除最旧的记录
    while (list.length > MAX_RECORDS) {
      list.pop();
    }
    StorageManager.saveHistory(list);
  }

  /**
   * 获取全部历史记录（最新的在最前面）
   */
  function getHistory() {
    return StorageManager.loadHistory();
  }

  /**
   * 清空历史记录
   */
  function clearHistory() {
    StorageManager.clearHistory();
  }

  return {
    addRecord,
    getHistory,
    clearHistory
  };
})();
