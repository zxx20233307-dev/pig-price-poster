/* ============================================================
   storageManager.js
   本地持久化存储模块
   职责：
   1. 封装 localStorage 的读写，供 priceManager / historyManager 使用
   2. 保存"用户修改后的价格表"，刷新页面后价格不会丢失
   3. 保存"底部备注/联系电话"等可编辑信息
   4. 所有方法都做了 try/catch 容错，避免浏览器隐私模式等场景报错导致页面崩溃
   ============================================================ */

const StorageManager = (function () {
  // localStorage 的 key 统一加前缀，避免和其他网站/页面冲突
  const PRICE_KEY = 'porkPoster_prices_v1';
  const FOOTER_KEY = 'porkPoster_footer_v1';
  const HISTORY_KEY = 'porkPoster_history_v1';
  const IMAGES_KEY = 'porkPoster_images_v1';

  /**
   * 安全地读取 localStorage 并解析 JSON
   */
  function safeGet(key) {
    try {
      const raw = window.localStorage.getItem(key);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (e) {
      console.warn('读取本地存储失败：', key, e);
      return null;
    }
  }

  /**
   * 安全地写入 localStorage
   */
  function safeSet(key, value) {
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (e) {
      console.warn('写入本地存储失败：', key, e);
      return false;
    }
  }

  function safeRemove(key) {
    try {
      window.localStorage.removeItem(key);
    } catch (e) {
      console.warn('清除本地存储失败：', key, e);
    }
  }

  // ---------------- 价格相关 ----------------

  function savePrices(priceMap) {
    return safeSet(PRICE_KEY, priceMap);
  }

  function loadPrices() {
    return safeGet(PRICE_KEY);
  }

  function clearPrices() {
    safeRemove(PRICE_KEY);
  }

  // ---------------- 底部信息相关 ----------------

  function saveFooter(footerObj) {
    return safeSet(FOOTER_KEY, footerObj);
  }

  function loadFooter() {
    return safeGet(FOOTER_KEY);
  }

  function clearFooter() {
    safeRemove(FOOTER_KEY);
  }

  // ---------------- 历史记录相关（底层存取，具体逻辑在 historyManager.js） ----------------

  function saveHistory(historyList) {
    return safeSet(HISTORY_KEY, historyList);
  }

  function loadHistory() {
    return safeGet(HISTORY_KEY) || [];
  }

  function clearHistory() {
    safeRemove(HISTORY_KEY);
  }

  // ---------------- 海报装饰图片相关（用户上传的真实图片，Base64存储） ----------------
  // 注意：图片以 dataURL 形式存储，体积较大，localStorage 单个域名一般有5-10MB上限，
  // 如果用户上传的图片过大会保存失败，app.js 会做压缩/提示

  function saveImages(imagesObj) {
    return safeSet(IMAGES_KEY, imagesObj);
  }

  function loadImages() {
    return safeGet(IMAGES_KEY);
  }

  function clearImages() {
    safeRemove(IMAGES_KEY);
  }

  return {
    savePrices,
    loadPrices,
    clearPrices,
    saveFooter,
    loadFooter,
    clearFooter,
    saveHistory,
    loadHistory,
    clearHistory,
    saveImages,
    loadImages,
    clearImages
  };
})();
