/* ============================================================
   priceManager.js
   价格管理模块
   职责：
   1. 加载 products.json 中的商品基础数据（分类、名称、初始价、单位）
   2. 结合 storageManager 中保存的“用户修改过的价格”，合并出当前价格
   3. 提供统一的读取、修改、校验、重置价格的方法给 app.js 使用
   4. 每个商品会生成一个稳定的 key（itemKey），用于价格存取和表单绑定
   ============================================================ */

const PriceManager = (function () {
  // 原始商品数据（来自 products.json，不会被修改）
  let rawData = null;

  // 当前生效的数据（rawData 的深拷贝 + 本地存储覆盖后的价格）
  let liveData = null;

  /**
   * 给每个商品生成稳定唯一的 key
   * 规则：分类id + (是否推广子区) + 序号
   */
  function makeItemKey(categoryId, index, isSub) {
    return isSub ? `${categoryId}__sub__${index}` : `${categoryId}__${index}`;
  }

  /**
   * 加载 products.json 文件
   */
  async function loadProducts() {
    const res = await fetch('./products.json');
    if (!res.ok) {
      throw new Error('商品数据加载失败，请检查 products.json 是否存在');
    }
    rawData = await res.json();
    // 深拷贝一份作为当前可用数据
    liveData = JSON.parse(JSON.stringify(rawData));

    // 给每个商品打上 key，方便后续通过 key 查找、更新
    liveData.categories.forEach((cat) => {
      cat.items.forEach((item, idx) => {
        item.key = makeItemKey(cat.id, idx, false);
      });
      if (cat.subsection) {
        cat.subsection.items.forEach((item, idx) => {
          item.key = makeItemKey(cat.id, idx, true);
        });
      }
    });

    // 合并本地存储中保存过的价格修改
    applyStoredOverrides();

    return liveData;
  }

  /**
   * 把 storageManager 中保存的价格覆盖到 liveData 上
   */
  function applyStoredOverrides() {
    const stored = StorageManager.loadPrices(); // { itemKey: price }
    if (!stored) return;
    forEachItem((item) => {
      if (Object.prototype.hasOwnProperty.call(stored, item.key)) {
        const val = Number(stored[item.key]);
        if (!isNaN(val) && val >= 0) {
          item.price = val;
        }
      }
    });

    // 底部备注/电话等也可能被修改过
    const storedFooter = StorageManager.loadFooter();
    if (storedFooter) {
      liveData.footer = Object.assign({}, liveData.footer, storedFooter);
    }

    // 用户上传过的海报装饰图片
    const storedImages = StorageManager.loadImages();
    if (storedImages) {
      liveData.poster.images = Object.assign({}, liveData.poster.images, storedImages);
    }
  }

  /**
   * 遍历所有商品（含推广子区）
   */
  function forEachItem(callback) {
    liveData.categories.forEach((cat) => {
      cat.items.forEach((item) => callback(item, cat));
      if (cat.subsection) {
        cat.subsection.items.forEach((item) => callback(item, cat));
      }
    });
  }

  /**
   * 获取当前全部分类数据（供左侧表单和海报渲染使用）
   */
  function getAllCategories() {
    return liveData.categories;
  }

  /**
   * 获取顶部标题等海报基础信息
   */
  function getPosterMeta() {
    return liveData.poster;
  }

  /**
   * 获取底部信息
   */
  function getFooter() {
    return liveData.footer;
  }

  /**
   * 根据 key 查找商品
   */
  function findItemByKey(key) {
    let found = null;
    forEachItem((item) => {
      if (item.key === key) found = item;
    });
    return found;
  }

  /**
   * 校验价格输入是否合法
   * 合法条件：非空、是数字、大于等于0、最多两位小数
   */
  function validatePrice(value) {
    if (value === '' || value === null || value === undefined) {
      return { valid: false, message: '价格不能为空' };
    }
    const num = Number(value);
    if (isNaN(num)) {
      return { valid: false, message: '请输入数字' };
    }
    if (num < 0) {
      return { valid: false, message: '价格不能为负数' };
    }
    if (num > 99999) {
      return { valid: false, message: '价格数值过大' };
    }
    return { valid: true, value: Math.round(num * 100) / 100 };
  }

  /**
   * 更新单个商品价格（只更新内存中的 liveData，不写入 localStorage）
   * 真正的持久化保存由 app.js 调用 saveAll() 触发
   */
  function updatePriceInMemory(key, newValue) {
    const check = validatePrice(newValue);
    if (!check.valid) return check;
    const item = findItemByKey(key);
    if (!item) return { valid: false, message: '未找到该商品' };
    item.price = check.value;
    return { valid: true, value: check.value };
  }

  /**
   * 一键保存：把当前内存中的全部价格写入 localStorage，并记录历史
   */
  function saveAll(previousSnapshot) {
    const priceMap = {};
    forEachItem((item) => {
      priceMap[item.key] = item.price;
    });
    StorageManager.savePrices(priceMap);
    StorageManager.saveFooter(liveData.footer);
    StorageManager.saveImages(liveData.poster.images || {});

    // 生成历史记录：对比保存前后的价格差异
    if (previousSnapshot) {
      const changes = [];
      forEachItem((item) => {
        const oldVal = previousSnapshot[item.key];
        if (oldVal !== undefined && Number(oldVal) !== Number(item.price)) {
          changes.push({
            key: item.key,
            name: item.name,
            oldPrice: oldVal,
            newPrice: item.price
          });
        }
      });
      if (changes.length > 0) {
        HistoryManager.addRecord(changes);
      }
    }
    return priceMap;
  }

  /**
   * 获取当前全部价格的快照（用于保存前后对比生成历史）
   */
  function getSnapshot() {
    const snap = {};
    forEachItem((item) => {
      snap[item.key] = item.price;
    });
    return snap;
  }

  /**
   * 重置：把所有价格恢复为 products.json 中的初始值，并清空本地存储的价格
   */
  function resetAll() {
    liveData = JSON.parse(JSON.stringify(rawData));
    liveData.categories.forEach((cat) => {
      cat.items.forEach((item, idx) => {
        item.key = makeItemKey(cat.id, idx, false);
      });
      if (cat.subsection) {
        cat.subsection.items.forEach((item, idx) => {
          item.key = makeItemKey(cat.id, idx, true);
        });
      }
    });
    StorageManager.clearPrices();
    StorageManager.clearFooter();
    StorageManager.clearImages();
    return liveData;
  }

  /**
   * 更新底部备注/电话等信息（内存中）
   */
  function updateFooterField(field, value) {
    liveData.footer[field] = value;
  }

  /**
   * 获取当前海报装饰图片配置
   */
  function getImages() {
    return liveData.poster.images || {};
  }

  /**
   * 更新某个位置的图片（slot: heroLeft / heroRight / midBanner / bottomLeft / bottomRight）
   * value 为空字符串时表示清除该图片，海报会回退到内置矢量插画
   */
  function updatePosterImage(slot, dataUrl) {
    if (!liveData.poster.images) liveData.poster.images = {};
    liveData.poster.images[slot] = dataUrl || '';
  }

  return {
    loadProducts,
    getAllCategories,
    getPosterMeta,
    getFooter,
    findItemByKey,
    validatePrice,
    updatePriceInMemory,
    saveAll,
    getSnapshot,
    resetAll,
    updateFooterField,
    getImages,
    updatePosterImage
  };
})();
