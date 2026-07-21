/* ============================================================
   app.js
   主入口模块
   职责：
   1. 页面加载后：读取商品数据 -> 渲染左侧价格编辑表单 -> 渲染右侧海报预览
   2. 监听左侧价格输入框的修改，做校验提示
   3. 绑定"保存价格 / 重置价格 / 查看历史 / 导出图片"等按钮事件
   4. 绑定底部备注、联系电话等信息的编辑输入框
   ============================================================ */

(function () {
  // 保存价格前的快照，用于和保存后的价格对比生成历史记录
  let snapshotBeforeEdit = null;

  // 常用 DOM 元素
  let els = {};

  document.addEventListener('DOMContentLoaded', init);

  async function init() {
    cacheDom();
    bindEvents();

    try {
      await PriceManager.loadProducts();
    } catch (err) {
      console.error(err);
      els.priceForm.innerHTML = `<p class="error-text">商品数据加载失败：${err.message}</p>`;
      return;
    }

    snapshotBeforeEdit = PriceManager.getSnapshot();

    PosterEngine.init(els.posterCanvas);
    renderPriceForm();
    renderFooterForm();
    renderImageForm();
    PosterEngine.render();
  }

  function cacheDom() {
    els.priceForm = document.getElementById('priceForm');
    els.footerForm = document.getElementById('footerForm');
    els.imageForm = document.getElementById('imageForm');
    els.posterCanvas = document.getElementById('posterCanvas');
    els.posterSheet = document.getElementById('posterSheet');
    els.btnSave = document.getElementById('btnSave');
    els.btnReset = document.getElementById('btnReset');
    els.btnHistory = document.getElementById('btnHistory');
    els.btnExport = document.getElementById('btnExport');
    els.saveTip = document.getElementById('saveTip');
    els.historyModal = document.getElementById('historyModal');
    els.historyList = document.getElementById('historyList');
    els.btnCloseHistory = document.getElementById('btnCloseHistory');
    els.btnClearHistory = document.getElementById('btnClearHistory');
  }

  function bindEvents() {
    els.btnSave.addEventListener('click', onSaveClick);
    els.btnReset.addEventListener('click', onResetClick);
    els.btnHistory.addEventListener('click', onHistoryClick);
    els.btnExport.addEventListener('click', onExportClick);
    els.btnCloseHistory.addEventListener('click', () => toggleModal(false));
    els.btnClearHistory.addEventListener('click', onClearHistoryClick);
    // 点击弹层背景关闭
    els.historyModal.addEventListener('click', (e) => {
      if (e.target === els.historyModal) toggleModal(false);
    });
  }

  /* ---------------------- 左侧：价格编辑表单 ---------------------- */

  function renderPriceForm() {
    const categories = PriceManager.getAllCategories();
    let html = '';

    categories.forEach((cat) => {
      html += `<div class="pf-group">`;
      html += `<div class="pf-group-title" style="border-left-color:${cat.headerColor}">${escapeHtml(cat.name)}</div>`;
      cat.items.forEach((item) => {
        html += renderPriceRow(item);
      });
      if (cat.subsection) {
        html += `<div class="pf-sub-title">${escapeHtml(cat.subsection.title)}</div>`;
        cat.subsection.items.forEach((item) => {
          html += renderPriceRow(item);
        });
      }
      html += `</div>`;
    });

    els.priceForm.innerHTML = html;

    // 给每个输入框绑定"实时预览 + 校验"事件
    els.priceForm.querySelectorAll('.pf-input').forEach((input) => {
      input.addEventListener('input', onPriceInputChange);
    });
  }

  function renderPriceRow(item) {
    const unitText = PosterTemplate.unitLabel(item.unit);
    return `
      <div class="pf-row" data-key="${item.key}">
        <label class="pf-label" for="input-${item.key}">${escapeHtml(item.name)}</label>
        <div class="pf-input-wrap">
          <input
            id="input-${item.key}"
            class="pf-input"
            type="number"
            inputmode="decimal"
            step="0.1"
            min="0"
            value="${item.price}"
            data-key="${item.key}"
          />
          <span class="pf-unit">${unitText}</span>
        </div>
      </div>`;
  }

  function onPriceInputChange(e) {
    const key = e.target.dataset.key;
    const result = PriceManager.updatePriceInMemory(key, e.target.value);
    const row = e.target.closest('.pf-row');

    if (!result.valid) {
      row.classList.add('pf-row-error');
      showTip(`「${row.querySelector('.pf-label').textContent}」${result.message}`, true);
      return;
    }
    row.classList.remove('pf-row-error');
    hideTip();
    // 实时刷新海报预览
    PosterEngine.render();
  }

  /* ---------------------- 左侧：底部信息编辑表单 ---------------------- */

  function renderFooterForm() {
    const footer = PriceManager.getFooter();
    els.footerForm.innerHTML = `
      <div class="pf-group">
        <div class="pf-group-title" style="border-left-color:#c8281f">底部信息（可修改）</div>
        <div class="pf-row pf-row-text">
          <label class="pf-label">店铺名称</label>
          <input class="pf-text-input" data-field="companyName" value="${escapeAttr(footer.companyName)}" />
        </div>
        <div class="pf-row pf-row-text">
          <label class="pf-label">联系电话</label>
          <input class="pf-text-input" data-field="phone" value="${escapeAttr(footer.phone)}" />
        </div>
        <div class="pf-row pf-row-text">
          <label class="pf-label">报货时间备注</label>
          <input class="pf-text-input" data-field="hoursNote" value="${escapeAttr(footer.hoursNote)}" />
        </div>
        <div class="pf-row pf-row-text">
          <label class="pf-label">配送说明</label>
          <input class="pf-text-input" data-field="deliveryNote" value="${escapeAttr(footer.deliveryNote)}" />
        </div>
        <div class="pf-row pf-row-text">
          <label class="pf-label">定制说明</label>
          <input class="pf-text-input" data-field="customNote" value="${escapeAttr(footer.customNote)}" />
        </div>
      </div>`;

    els.footerForm.querySelectorAll('.pf-text-input').forEach((input) => {
      input.addEventListener('input', (e) => {
        PriceManager.updateFooterField(e.target.dataset.field, e.target.value);
        PosterEngine.render();
      });
    });
  }

  /* ---------------------- 左侧：海报装饰图片上传 ---------------------- */

  const IMAGE_SLOTS = [
    { key: 'heroLeft', label: '标题左上图（默认：生肉插画）' },
    { key: 'heroRight', label: '标题右上图（默认：小猪插画）' },
    { key: 'midBanner', label: '中部装饰图（默认：排骨插画）' },
    { key: 'bottomLeft', label: '底部左侧图（默认：肉盘插画）' },
    { key: 'bottomRight', label: '底部右侧图（默认：肉盘插画）' }
  ];

  // 上传图片体积上限（避免 localStorage 存不下），约 1.5MB
  const MAX_IMAGE_BYTES = 1.5 * 1024 * 1024;

  function renderImageForm() {
    const images = PriceManager.getImages();
    els.imageForm.innerHTML = IMAGE_SLOTS.map((slot) => {
      const has = !!images[slot.key];
      return `
        <div class="image-row" data-slot="${slot.key}">
          <span class="image-row-label">${escapeHtml(slot.label)}${has ? '（已上传）' : ''}</span>
          <div class="image-row-actions">
            <input type="file" accept="image/*" class="image-file-input" data-slot="${slot.key}" />
            ${has ? `<button type="button" class="btn-small" data-clear="${slot.key}">清除</button>` : ''}
          </div>
        </div>`;
    }).join('');

    els.imageForm.querySelectorAll('.image-file-input').forEach((input) => {
      input.addEventListener('change', onImageFileChange);
    });
    els.imageForm.querySelectorAll('[data-clear]').forEach((btn) => {
      btn.addEventListener('click', () => {
        PriceManager.updatePosterImage(btn.dataset.clear, '');
        renderImageForm();
        PosterEngine.render();
      });
    });
  }

  function onImageFileChange(e) {
    const file = e.target.files && e.target.files[0];
    const slot = e.target.dataset.slot;
    if (!file) return;

    if (file.size > MAX_IMAGE_BYTES) {
      alert('图片太大了（建议2MB以内），请换一张小一点的图片再试');
      e.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      PriceManager.updatePosterImage(slot, reader.result);
      renderImageForm();
      PosterEngine.render();
      showTip('图片已应用，别忘了点"保存价格"永久保存', false);
    };
    reader.onerror = () => {
      alert('图片读取失败，请重试');
    };
    reader.readAsDataURL(file);
  }

  /* ---------------------- 按钮事件 ---------------------- */

  function onSaveClick() {
    // 检查表单里是否还有未修正的错误
    const hasError = els.priceForm.querySelector('.pf-row-error');
    if (hasError) {
      showTip('存在未修正的价格，请检查红色标记的商品', true);
      return;
    }
    PriceManager.saveAll(snapshotBeforeEdit);
    snapshotBeforeEdit = PriceManager.getSnapshot();
    PosterEngine.render();
    showTip('✅ 已保存，刷新页面价格也不会丢失', false);
  }

  function onResetClick() {
    const ok = window.confirm('确定要把所有价格恢复为初始价格吗？此操作不可撤销。');
    if (!ok) return;
    PriceManager.resetAll();
    snapshotBeforeEdit = PriceManager.getSnapshot();
    renderPriceForm();
    renderFooterForm();
    renderImageForm();
    PosterEngine.render();
    showTip('已重置为初始价格', false);
  }

  function onHistoryClick() {
    renderHistoryList();
    toggleModal(true);
  }

  function onClearHistoryClick() {
    const ok = window.confirm('确定要清空全部历史记录吗？');
    if (!ok) return;
    HistoryManager.clearHistory();
    renderHistoryList();
  }

  function onExportClick() {
    ExportManager.exportAsImage(els.posterSheet, els.btnExport);
  }

  /* ---------------------- 历史记录弹层 ---------------------- */

  function renderHistoryList() {
    const history = HistoryManager.getHistory();
    if (!history || history.length === 0) {
      els.historyList.innerHTML = `<p class="history-empty">暂无修改记录</p>`;
      return;
    }
    els.historyList.innerHTML = history
      .map((record) => {
        const rows = record.changes
          .map(
            (c) =>
              `<div class="history-change-row">
                <span class="history-item-name">${escapeHtml(c.name)}</span>
                <span class="history-old">${c.oldPrice}</span>
                <span class="history-arrow">→</span>
                <span class="history-new">${c.newPrice}</span>
              </div>`
          )
          .join('');
        return `
          <div class="history-record">
            <div class="history-time">${record.time}</div>
            ${rows}
          </div>`;
      })
      .join('');
  }

  function toggleModal(show) {
    els.historyModal.classList.toggle('modal-visible', show);
  }

  /* ---------------------- 小工具 ---------------------- */

  let tipTimer = null;
  function showTip(text, isError) {
    els.saveTip.textContent = text;
    els.saveTip.classList.toggle('tip-error', !!isError);
    els.saveTip.classList.add('tip-visible');
    if (tipTimer) clearTimeout(tipTimer);
    tipTimer = setTimeout(hideTip, 3000);
  }
  function hideTip() {
    els.saveTip.classList.remove('tip-visible');
  }

  function escapeHtml(str) {
    return String(str).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }
  function escapeAttr(str) {
    return String(str).replace(/&/g, '&amp;').replace(/"/g, '&quot;');
  }
})();
