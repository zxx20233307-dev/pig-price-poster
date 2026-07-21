/* ============================================================
   posterTemplate.js
   海报 HTML 模板模块
   职责：
   1. 定义海报各个区块（顶部大标题+装饰图、商品分类板块、推广子区、
      活动特惠板块、底部装饰横幅/联系电话）的 HTML 结构
   2. 内置几组"矢量插画"（小猪、肉块、印章、餐盘），当用户没有上传
      真实图片时自动使用，保证海报视觉上和参考图接近；
      用户一旦上传了自己的真实图片，会优先显示用户的图片。
   3. 只负责"拼字符串"，不直接操作 DOM、不含业务逻辑
   ============================================================ */

const PosterTemplate = (function () {
  /* ============ 单位 / 价格格式化 ============ */

  function unitLabel(unit) {
    switch (unit) {
      case 'kg':
        return '元/公斤';
      case 'jin':
        return '元/斤';
      case 'piece':
        return '元/件';
      case 'flat':
        return '元';
      default:
        return '元/公斤';
    }
  }

  function formatPrice(price) {
    const num = Number(price);
    if (isNaN(num)) return '0';
    return String(Math.round(num * 100) / 100);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');
  }

  /* ============ 内置矢量插画（纯 SVG，非真实照片，用户可用自己的照片替换） ============ */

  const PIG_ART = `
    <svg viewBox="0 0 200 180" class="pt-art-svg">
      <ellipse cx="95" cy="120" rx="70" ry="48" fill="#f6b8c0"/>
      <ellipse cx="150" cy="70" rx="34" ry="30" fill="#f6b8c0"/>
      <ellipse cx="128" cy="42" rx="13" ry="16" fill="#f6b8c0" transform="rotate(-20 128 42)"/>
      <ellipse cx="168" cy="42" rx="13" ry="16" fill="#f6b8c0" transform="rotate(20 168 42)"/>
      <ellipse cx="128" cy="46" rx="6" ry="8" fill="#e88fa0" transform="rotate(-20 128 46)"/>
      <ellipse cx="168" cy="46" rx="6" ry="8" fill="#e88fa0" transform="rotate(20 168 46)"/>
      <ellipse cx="166" cy="78" rx="15" ry="11" fill="#f39aac"/>
      <circle cx="160" cy="76" r="2.6" fill="#8a3a45"/>
      <circle cx="172" cy="76" r="2.6" fill="#8a3a45"/>
      <circle cx="140" cy="60" r="3.4" fill="#3a2020"/>
      <circle cx="160" cy="58" r="3.4" fill="#3a2020"/>
      <ellipse cx="60" cy="150" rx="9" ry="16" fill="#f6b8c0"/>
      <ellipse cx="90" cy="158" rx="9" ry="16" fill="#f6b8c0"/>
      <ellipse cx="120" cy="156" rx="9" ry="16" fill="#f6b8c0"/>
      <ellipse cx="60" cy="164" rx="9" ry="6" fill="#e88fa0"/>
      <ellipse cx="90" cy="172" rx="9" ry="6" fill="#e88fa0"/>
      <ellipse cx="120" cy="170" rx="9" ry="6" fill="#e88fa0"/>
      <path d="M42 108 q-14 4 -10 -12" stroke="#e88fa0" stroke-width="5" fill="none" stroke-linecap="round"/>
    </svg>`;

  const MEAT_ART = `
    <svg viewBox="0 0 220 170" class="pt-art-svg">
      <rect x="10" y="105" width="190" height="26" rx="10" fill="#c98a4b"/>
      <rect x="10" y="105" width="190" height="10" rx="5" fill="#dba063"/>
      <path d="M40 100 q10 -70 70 -75 q55 -4 65 40 q8 34 -18 55 q-30 24 -75 18 q-38 -5 -42 -38 z" fill="#e97f76"/>
      <path d="M55 95 q6 -50 55 -60 q40 -8 52 22" fill="none" stroke="#c65a52" stroke-width="6" stroke-linecap="round"/>
      <ellipse cx="188" cy="60" rx="16" ry="20" fill="#f3ede0"/>
      <ellipse cx="188" cy="60" rx="9" ry="14" fill="#e4dcc8"/>
      <path d="M188 40 q4 -14 -2 -22" stroke="#7a9a5a" stroke-width="4" fill="none" stroke-linecap="round"/>
      <ellipse cx="30" cy="45" rx="15" ry="18" fill="#f3ede0"/>
      <ellipse cx="30" cy="45" rx="8" ry="12" fill="#e4dcc8"/>
    </svg>`;

  const RIBS_ART = `
    <svg viewBox="0 0 260 150" class="pt-art-svg">
      <g>
        <rect x="18" y="55" width="150" height="20" rx="8" fill="#e2867c" transform="rotate(-6 93 65)"/>
        <rect x="18" y="78" width="160" height="20" rx="8" fill="#d97468" transform="rotate(-3 98 88)"/>
        <rect x="24" y="100" width="140" height="18" rx="8" fill="#e2867c" transform="rotate(-8 94 109)"/>
        <rect x="30" y="34" width="120" height="18" rx="8" fill="#eb958b" transform="rotate(-4 90 43)"/>
      </g>
      <ellipse cx="205" cy="55" rx="17" ry="21" fill="#f3ede0"/>
      <ellipse cx="205" cy="55" rx="9" ry="14" fill="#e4dcc8"/>
      <path d="M205 34 q4 -16 -3 -24" stroke="#7a9a5a" stroke-width="4" fill="none" stroke-linecap="round"/>
      <ellipse cx="232" cy="70" rx="13" ry="16" fill="#f3ede0"/>
      <path d="M180 110 q10 -14 26 -10" stroke="#5a8a4a" stroke-width="5" fill="none" stroke-linecap="round"/>
      <path d="M190 118 q8 -16 24 -14" stroke="#6ea057" stroke-width="5" fill="none" stroke-linecap="round"/>
    </svg>`;

  const BADGE_ART = `
    <svg viewBox="0 0 120 120" class="pt-badge-svg">
      <circle cx="60" cy="60" r="52" fill="#f4cf6b" stroke="#c8951f" stroke-width="4"/>
      <circle cx="60" cy="60" r="42" fill="none" stroke="#c8951f" stroke-width="2" stroke-dasharray="4 3"/>
      <text x="60" y="52" text-anchor="middle" font-size="15" font-weight="900" fill="#8a4a12">品质保证</text>
      <text x="60" y="72" text-anchor="middle" font-size="13" font-weight="700" fill="#8a4a12">诚信经营</text>
    </svg>`;

  function plateArt(rotate) {
    return `
    <svg viewBox="0 0 160 160" class="pt-art-svg" style="transform:rotate(${rotate}deg)">
      <ellipse cx="80" cy="80" rx="72" ry="60" fill="#ffffff" opacity="0.9"/>
      <ellipse cx="80" cy="80" rx="60" ry="49" fill="none" stroke="#e8dfce" stroke-width="3"/>
      <ellipse cx="55" cy="70" rx="26" ry="16" fill="#e2867c" transform="rotate(-15 55 70)"/>
      <ellipse cx="95" cy="80" rx="28" ry="17" fill="#d97468" transform="rotate(10 95 80)"/>
      <ellipse cx="70" cy="98" rx="24" ry="14" fill="#eb958b" transform="rotate(-6 70 98)"/>
      <path d="M40 105 q10 -10 22 -6" stroke="#5a8a4a" stroke-width="4" fill="none" stroke-linecap="round"/>
    </svg>`;
  }

  /* ============ 通用小组件 ============ */

  function renderItemRow(item) {
    const noteHtml = item.note ? `<span class="pt-note">&lt;${escapeHtml(item.note)}&gt;</span>` : '';
    const tagHtml = item.tag ? `<span class="pt-tag">${escapeHtml(item.tag)}</span>` : '';
    return `
      <div class="pt-item-row">
        <span class="pt-item-name">${tagHtml}${escapeHtml(item.name)}${noteHtml}</span>
        <span class="pt-item-price">${formatPrice(item.price)}<em>${unitLabel(item.unit)}</em></span>
      </div>`;
  }

  function renderCategoryBlock(cat) {
    const rows = cat.items.map(renderItemRow).join('');
    let subHtml = '';
    if (cat.subsection) {
      const subRows = cat.subsection.items.map(renderItemRow).join('');
      subHtml = `
        <div class="pt-subsection">
          <div class="pt-subsection-title">* ${escapeHtml(cat.subsection.title)}</div>
          ${subRows}
        </div>`;
    }
    return `
      <div class="pt-block">
        <div class="pt-block-header" style="background:${cat.headerColor}">${escapeHtml(cat.name)}</div>
        <div class="pt-block-body">
          ${rows}
          ${subHtml}
        </div>
      </div>`;
  }

  function renderHuodongBlock(cat) {
    const rows = cat.items.map(renderItemRow).join('');
    return `
      <div class="pt-block pt-huodong">
        <div class="pt-huodong-header">🔥 ${escapeHtml(cat.name)} 🔥</div>
        <div class="pt-block-body">
          ${rows}
        </div>
      </div>`;
  }

  function imageSlot(userImage, fallbackArtHtml, extraClass) {
    if (userImage) {
      return `<div class="pt-art-frame ${extraClass || ''}"><img src="${userImage}" class="pt-art-img" /></div>`;
    }
    return `<div class="pt-art-frame ${extraClass || ''}">${fallbackArtHtml}</div>`;
  }

  /* ============ 顶部大标题 + 装饰图 ============ */

  function renderHeader(meta) {
    const images = meta.images || {};
    const tags = (meta.checkTags || [])
      .map((t) => `<span class="pt-checktag">✔ ${escapeHtml(t)}</span>`)
      .join('');
    return `
      <div class="pt-hero-band">
        ${imageSlot(images.heroLeft, MEAT_ART, 'pt-hero-left')}
        <div class="pt-hero-center">
          <h1 class="pt-main-title">${escapeHtml(meta.mainTitle)}</h1>
          <div class="pt-sub-title">${escapeHtml(meta.subTitle)}</div>
          <div class="pt-check-row">${tags}</div>
        </div>
        ${imageSlot(images.heroRight, PIG_ART, 'pt-hero-right')}
      </div>`;
  }

  /* ============ 底部信息区 ============ */

  function renderFooterNotes(footer) {
    const surcharges = (footer.surchargeNotes || [])
      .map((s) => `<div>${escapeHtml(s)}</div>`)
      .join('');
    return `
      <div class="pt-footer-notes">
        <div class="pt-footer-item">
          <span class="pt-footer-icon">🕔</span>
          <span>${escapeHtml(footer.hoursNote)}</span>
        </div>
        <div class="pt-footer-item">
          <span class="pt-footer-icon">🚚</span>
          <span>${escapeHtml(footer.deliveryNote)}</span>
        </div>
        <div class="pt-footer-item pt-surcharge">
          <span class="pt-footer-icon">📋</span>
          <div>${surcharges}</div>
        </div>
      </div>`;
  }

  function renderBottomBanner(footer, images) {
    return `
      <div class="pt-bottom-custom">${escapeHtml(footer.customNote)}</div>
      <div class="pt-bottom-banner">
        ${imageSlot(images.bottomLeft, plateArt(-8), 'pt-bottom-plate pt-bottom-plate-left')}
        <div class="pt-bottom-contact">
          <span class="pt-company">${escapeHtml(footer.companyName)}</span>
          <span class="pt-phone">📞 ${escapeHtml(footer.phone)}</span>
        </div>
        ${imageSlot(images.bottomRight, plateArt(8), 'pt-bottom-plate pt-bottom-plate-right')}
        <div class="pt-badge-frame">${BADGE_ART}</div>
      </div>
      <div class="pt-footer-slogan">· ${escapeHtml(footer.bottomSlogan)} ·</div>`;
  }

  /* ============ 整张海报组装 ============ */

  function buildPosterHTML(categories, meta, footer) {
    const byId = {};
    categories.forEach((c) => (byId[c.id] = c));
    const images = meta.images || {};

    const col1 = ['baitiao', 'duan', 'jingrou']
      .filter((id) => byId[id])
      .map((id) => renderCategoryBlock(byId[id]))
      .join('');

    const col2Parts = [];
    if (byId['paigu']) col2Parts.push(renderCategoryBlock(byId['paigu']));
    col2Parts.push(imageSlot(images.midBanner, RIBS_ART, 'pt-mid-banner'));
    if (byId['huodong']) col2Parts.push(renderHuodongBlock(byId['huodong']));
    const col2 = col2Parts.join('');

    const col3 = ['fuchan', 'dongpin', 'qinyu']
      .filter((id) => byId[id])
      .map((id) => renderCategoryBlock(byId[id]))
      .join('');

    return `
      ${renderHeader(meta)}
      <div class="pt-content-card">
        <div class="pt-columns">
          <div class="pt-col">${col1}</div>
          <div class="pt-col">${col2}</div>
          <div class="pt-col">${col3}</div>
        </div>
      </div>
      <div class="pt-footer">
        ${renderFooterNotes(footer)}
        ${renderBottomBanner(footer, images)}
      </div>`;
  }

  return {
    buildPosterHTML,
    formatPrice,
    unitLabel
  };
})();
