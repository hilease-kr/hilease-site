/* Hi-Lease 통합 1단계 무료 상담 팝업 (하이리스.com 모든 페이지 공용) */
(function(){
  if(window.__hiConsultLoaded) return;
  window.__hiConsultLoaded = true;

  var PIXEL_ID = "1494352202083148";
  var LEAD_API = "https://hilease-consultation.blackpetal131072.chatgpt.site/api/leads";
  var EVENT_API = "https://hilease-consultation.blackpetal131072.chatgpt.site/api/events";
  var CONSULT_BASE = "https://hilease-consultation.blackpetal131072.chatgpt.site/mobile/consult";

  /* ===== 카카오톡 채널 상담 (1:1 채팅 직행) — 빈 문자열이면 버튼을 표시하지 않음 ===== */
  var KAKAO_CHANNEL_URL = "https://pf.kakao.com/_xdxbikX/chat";
  window.HI_KAKAO_CHANNEL_URL = KAKAO_CHANNEL_URL;
  var KAKAO_ICON_SVG = '<svg class="hi-kakao-icon" viewBox="0 0 30 20" width="24" height="16" aria-hidden="true" focusable="false"><path fill="currentColor" d="M15 1C7.6 1 1.5 4.5 1.5 8.9c0 2.5 1.6 4.7 4.1 6.1L4.3 18.6c-.2.6.4 1.1 1 0.8 2.4-1.1 4.3-2.4 5.6-3.8 1.3.2 2.7.3 4.1.3 7.4 0 13.5-3.1 13.5-7 0-4.4-6.1-7.9-13.5-7.9z"/></svg>';
  window.hiTrackKakaoClick = function(location){
    try{
      if(typeof window.fbq === "function") window.fbq("trackCustom", "KakaoChatClick", { location: location });
    }catch(e){}
  };
  window.hiKakaoButton = function(location, label, className){
    if(!KAKAO_CHANNEL_URL) return null;
    var a = document.createElement("a");
    a.className = className || "hi-kakao";
    a.href = KAKAO_CHANNEL_URL;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.setAttribute("data-hi-kakao", location);
    a.innerHTML = KAKAO_ICON_SVG;
    a.appendChild(document.createTextNode(label || "카카오톡 상담하기"));
    a.addEventListener("click", function(){ window.hiTrackKakaoClick(location); });
    return a;
  };

  /* ===== 행동 추적 (05-FE) — 세션/랜딩/캠페인 연결, 개인정보(name/phone/email)는 절대 보내지 않음 ===== */
  function makeId(){
    try{ if(window.crypto && typeof window.crypto.randomUUID === "function") return window.crypto.randomUUID(); }catch(err){}
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function(c){
      var r = Math.random() * 16 | 0;
      return (c === "x" ? r : (r & 3 | 8)).toString(16);
    });
  }
  var SESSION_KEY = "hi_ev_session_id";
  var sessionId = "";
  try{ sessionId = sessionStorage.getItem(SESSION_KEY) || ""; }catch(e){}
  if(!sessionId){ sessionId = "s_" + makeId(); try{ sessionStorage.setItem(SESSION_KEY, sessionId); }catch(e){} }
  var landingPath = location.pathname + location.search;
  var pageParams = new URLSearchParams(location.search);
  var activeUtm = null;
  var IS_TEST = pageParams.get("hi_test") === "1" || !/(^|\.)xn--oy2b27nt4dnpr\.com$/.test(location.hostname);
  function defaultCampaignName(){
    if(location.pathname.indexOf("no-credit") !== -1) return "no_credit_rent";
    if(location.pathname.indexOf("lease") !== -1) return "hyundai_capital";
    if(location.pathname.indexOf("ev") !== -1) return "brand_site";
    return "brand_site";
  }
  function sendEvent(eventType, extra, opts){
    try{
      var payload = {
        eventType: eventType,
        eventId: "ev_" + makeId(),
        sessionId: sessionId,
        campaign: (activeUtm && activeUtm.utm_campaign) || pageParams.get("utm_campaign") || defaultCampaignName(),
        source: (activeUtm && activeUtm.utm_source) || pageParams.get("utm_source") || "hilease",
        medium: (activeUtm && activeUtm.utm_medium) || pageParams.get("utm_medium") || "website",
        content: (activeUtm && activeUtm.utm_content) || pageParams.get("utm_content") || "",
        landingPath: landingPath,
        occurredAt: new Date().toISOString(),
        isTest: IS_TEST
      };
      if(extra) for(var k in extra){ if(extra[k] !== undefined && extra[k] !== null && extra[k] !== "") payload[k] = extra[k]; }
      delete payload.name; delete payload.phone; delete payload.email;
      var init = { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) };
      if(opts && opts.keepalive) init.keepalive = true;
      fetch(EVENT_API, init).catch(function(){});
    }catch(e){}
  }
  window.hiSendEvent = sendEvent;
  window.hiTrackVehicleView = function(label, loc){
    var text = String(label || "").replace(/\s+/g, " ").trim().slice(0, 80);
    if(!text) return;
    var now = Date.now();
    try{
      if(window.__hiLastVehicle && window.__hiLastVehicle.label === text && now - window.__hiLastVehicle.at < 120000) return;
      window.__hiLastVehicle = { label: text, at: now };
    }catch(e){}
    sendEvent("VehicleView", { vehicleLabel: text, triggerLocation: loc || "vehicle" });
  };

  /* ===== Meta 픽셀 훅 — 홈에 이미 정의돼 있으면 그대로 쓰고, 다른 페이지에도 같은 픽셀을 연결 ===== */
  if(!window.HI_LEASE_PIXEL_ID) window.HI_LEASE_PIXEL_ID = PIXEL_ID;
  if(typeof window.hiTrackEvent !== "function"){
    window.hiTrackEvent = function(name, params){
      try{
        if(!window.HI_LEASE_PIXEL_ID || typeof window.fbq !== "function") return;
        var data = {}, opts = {};
        if(params) for(var k in params){ if(k === "eventID") opts.eventID = params[k]; else data[k] = params[k]; }
        var standard = {Lead:1, PageView:1, ViewContent:1, InitiateCheckout:1, CompleteRegistration:1, Contact:1};
        window.fbq(standard[name] ? "track" : "trackCustom", name, data, opts);
      }catch(e){}
    };
  }
  if(typeof window.hiTrackLead !== "function"){
    window.hiTrackLead = function(phone, params){
      try{
        if(!window.HI_LEASE_PIXEL_ID || typeof window.fbq !== "function") return;
        var digits = String(phone || "").replace(/\D/g, "");
        var eventID = (params && params.eventID) || ("lead_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 8));
        var data = {};
        if(params) for(var k in params){ if(k !== "eventID") data[k] = params[k]; }
        // ph advanced matching paused per privacy review (2026-12-27)
        // if(digits.length >= 10){
        //   var cc = digits.charAt(0) === "0" ? "82" + digits.slice(1) : digits;
        //   window.fbq("init", window.HI_LEASE_PIXEL_ID, {ph: cc});
        // }
        window.fbq("track", "Lead", data, {eventID: eventID});
      }catch(e){}
    };
  }
  (function loadPixel(){
    var id = window.HI_LEASE_PIXEL_ID;
    if(!id || window.fbq) return;
    !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version="2.0";n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,"script","https://connect.facebook.net/en_US/fbevents.js");
    window.fbq("init", id);
    window.fbq("track", "PageView");
  })();

  var CSS = `
body:has(#hi-consult[open]){overflow:hidden}
#hi-consult{width:min(430px,92vw);max-width:92vw;max-height:min(92dvh,760px);margin:auto;padding:0;border:0;border-radius:20px;background:#fff;color:#111f34;box-shadow:0 30px 80px rgba(2,15,34,.5);overflow:hidden}
#hi-consult::backdrop{background:rgba(2,15,34,.66)}
#hi-consult[open]{display:flex;flex-direction:column}
#hi-consult [hidden]{display:none!important}
#hi-consult span{color:inherit}
#hi-consult .hic-top{display:flex;align-items:center;justify-content:space-between;gap:12px;flex:none;padding:13px 18px;background:#020f22;color:#fff}
#hi-consult .hic-brand{margin:0;font:italic 950 1.35rem P,sans-serif;letter-spacing:-.055em;line-height:1.2;color:#fff}
#hi-consult .hic-brand span{color:#59acff}
#hi-consult .hic-brand em{margin-left:8px;padding:4px 8px;border-radius:6px;background:#1766ed;color:#fff;font:650 .78rem P,sans-serif;font-style:normal;letter-spacing:-.01em;vertical-align:2px}
#hi-consult .hic-close{width:36px;height:36px;flex:none;display:grid;place-items:center;border:0;border-radius:10px;background:#ffffff1f;color:#fff;font-size:17px;line-height:1;cursor:pointer}
#hi-consult .hic-close:hover{background:#ffffff38}
#hi-consult .hic-body{padding:22px 22px 20px;overflow:auto}
#hi-consult .hic-title{margin:0;font-size:1.35rem;font-weight:800;letter-spacing:-.045em;line-height:1.3;color:#111f34}
#hi-consult .hic-reassure{margin:9px 0 0;padding:9px 11px;border-radius:9px;background:#f0f6ff;color:#1c4f9e;font-size:.85rem;font-weight:700;line-height:1.45;letter-spacing:-.02em}
#hi-consult .hic-kakao{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;height:48px;margin-top:12px;box-sizing:border-box;border-radius:10px;padding:0 12px;background:#fee500;color:#191600;font:800 1.02rem P,sans-serif;letter-spacing:-.03em;line-height:1.2;text-decoration:none;white-space:nowrap}
#hi-consult .hic-kakao:hover{background:#f5dc00}
#hi-consult .hic-kakao svg{flex:none;width:24px;height:16px}
#hi-consult .hic-field{display:block;margin-top:13px}
#hi-consult .hic-field span{display:block;margin-bottom:6px;font-size:.86rem;font-weight:700;color:#34455e}
#hi-consult .hic-field input{width:100%;padding:13px 14px;border:1.5px solid #cfdcec;border-radius:11px;background:#fff;color:#111f34;font:inherit;font-size:1rem;letter-spacing:-.02em}
#hi-consult .hic-field input::placeholder{color:#9aa8ba}
#hi-consult .hic-field input:focus{outline:2px solid #b9d2ff;border-color:#1766ed}
#hi-consult .hic-consent-row{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:15px}
#hi-consult .hic-consent{display:flex;align-items:center;gap:8px;font-size:.9rem;font-weight:650;color:#34455e;cursor:pointer}
#hi-consult .hic-consent input{width:19px;height:19px;margin:0;flex:none;accent-color:#1766ed}
#hi-consult .hic-more{border:0;padding:2px 0;background:none;color:#526176;font:inherit;font-size:.82rem;font-weight:650;white-space:nowrap;cursor:pointer}
#hi-consult .hic-more[aria-expanded=true]{color:#1766ed}
#hi-consult .hic-policy{margin-top:10px;padding:12px 14px;border:1px solid #e0e8f2;border-radius:10px;background:#f3f7fc;font-size:.82rem;line-height:1.6;color:#526176}
#hi-consult .hic-policy p{margin:2px 0;font-size:.82rem;line-height:1.6;color:#526176}
#hi-consult .hic-policy-link{display:inline-block;margin-top:6px;border:0;padding:0;background:none;color:#1766ed;font:inherit;font-size:.82rem;font-weight:700;text-decoration:underline;cursor:pointer}
#hi-consult .hic-error{margin-top:10px;font-size:.87rem;font-weight:700;color:#c62828}
#hi-consult .hic-error:empty{display:none}
#hi-consult .hic-fallback{margin-top:8px;font-size:.87rem;font-weight:650}
#hi-consult .hic-fallback a{color:#1766ed;font-weight:700;text-decoration:underline}
#hi-consult .hic-submit{display:block;width:100%;margin-top:16px;border:0;border-radius:10px;padding:15px 18px;background:#0d3b8f;color:#fff;font:inherit;font-size:1.05rem;font-weight:750;cursor:pointer}
#hi-consult .hic-submit:hover{background:#092c6e}
#hi-consult .hic-submit:disabled{opacity:.65;cursor:default}
#hi-consult .hic-secure{margin-top:11px;font-size:.8rem;color:#6c7a8f;text-align:center}
#hi-consult .hic-foot{margin-top:4px;font-size:.8rem;color:#6c7a8f;text-align:center}
#hi-consult .hic-foot a{color:#0d3b8f;font-weight:700}
#hi-consult .hic-done{padding:34px 24px 28px;text-align:center;overflow:auto}
#hi-consult .hic-done-icon{width:64px;height:64px;margin:0 auto 16px;display:grid;place-items:center;border-radius:50%;background:#eaf2ff;color:#1766ed}
#hi-consult .hic-done h3{margin:0;font-size:1.3rem;font-weight:800;letter-spacing:-.045em;line-height:1.35;color:#111f34}
#hi-consult .hic-done p{margin-top:8px;font-size:.95rem;line-height:1.55;color:#34455e}
@media(max-width:800px){
 #hi-consult{width:92vw;max-height:90dvh}
 #hi-consult .hic-body{padding:18px 18px 16px}
}
#hi-sticky{display:none}
#hi-sticky .hi-sticky-note{display:none}
body:has(dialog[open]) #hi-sticky,html.hi-dialog-open #hi-sticky{display:none}
@media(max-width:800px){
 body{padding-bottom:84px}
 #hi-sticky{display:flex;align-items:center;gap:7px;position:fixed;left:0;right:0;bottom:0;z-index:50;box-sizing:border-box;padding:10px 10px max(10px,env(safe-area-inset-bottom));background:rgba(255,255,255,.97);border-top:1px solid #dbe5f1;box-shadow:0 -6px 20px rgba(2,15,34,.12)}
 #hi-sticky .hi-sticky-consult{flex:1.28 1 0;min-width:0;height:48px;display:flex;align-items:center;justify-content:center;border:0;border-radius:10px;padding:0 4px;background:#1766ed;color:#fff;font:800 .95rem P,sans-serif;letter-spacing:-.03em;cursor:pointer;white-space:nowrap}
 #hi-sticky .hi-sticky-consult:active{background:#1253c5}
 #hi-sticky .hi-sticky-kakao{flex:1.28 1 0;min-width:0;height:48px;display:flex;align-items:center;justify-content:center;gap:5px;box-sizing:border-box;border-radius:10px;padding:0 4px;background:#fee500;color:#191600;font:800 .95rem P,sans-serif;letter-spacing:-.03em;text-decoration:none;white-space:nowrap}
 #hi-sticky .hi-sticky-kakao:active{background:#f0d800}
 #hi-sticky .hi-sticky-kakao svg{flex:none;width:21px;height:14px}
 #hi-sticky .hi-sticky-tel{flex:1 1 0;min-width:86px;height:48px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1px;box-sizing:border-box;border:1.5px solid #c5d6ee;border-radius:10px;background:#eef4ff;color:#0d3b8f;text-decoration:none;line-height:1.1}
 #hi-sticky .hi-sticky-tel b{font:800 .9rem P,sans-serif;letter-spacing:-.02em}
 #hi-sticky .hi-sticky-tel small{font:650 .72rem P,sans-serif;color:#345a9a;white-space:nowrap}
}
@media(min-width:801px){
 body{padding-bottom:112px}
 #hi-sticky{display:flex;align-items:center;justify-content:space-between;gap:20px;position:fixed;left:50%;right:auto;bottom:16px;transform:translateX(-50%);width:min(1160px,calc(100vw - 48px));max-width:none;z-index:50;box-sizing:border-box;padding:18px 28px;border-radius:18px;background:rgba(5,19,43,.94);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);border:1px solid rgba(148,179,232,.22);box-shadow:0 14px 36px rgba(2,15,34,.36)}
 #hi-sticky .hi-sticky-note{display:flex;align-items:center;gap:11px;flex:0 1 auto;min-width:0;font:700 1.12rem/1.3 P,sans-serif;letter-spacing:-.02em;color:rgba(235,242,255,.92);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
 #hi-sticky .hi-sticky-note:before{content:"";flex:0 0 auto;width:10px;height:10px;border-radius:50%;background:#3b82f6;box-shadow:0 0 0 5px rgba(59,130,246,.22)}
 #hi-sticky .hi-sticky-consult{flex:0 0 auto;margin-left:auto;height:54px;display:flex;align-items:center;justify-content:center;border:0;border-radius:12px;padding:0 30px;background:#1766ed;color:#fff;font:800 1.1rem P,sans-serif;letter-spacing:-.03em;cursor:pointer;white-space:nowrap;transition:background .15s}
 #hi-sticky .hi-sticky-consult:hover{background:#2573f5}
 #hi-sticky .hi-sticky-kakao{flex:0 0 auto;height:54px;display:flex;align-items:center;justify-content:center;gap:8px;box-sizing:border-box;border-radius:999px;padding:0 18px;background:#fee500;color:#191600;font:800 1.05rem P,sans-serif;letter-spacing:-.02em;text-decoration:none;white-space:nowrap;transition:background .15s}
 #hi-sticky .hi-sticky-kakao:hover{background:#f5dc00}
 #hi-sticky .hi-sticky-kakao svg{flex:none;width:24px;height:16px}
 #hi-sticky .hi-sticky-tel{flex:0 0 auto;height:54px;display:flex;flex-direction:row;align-items:center;justify-content:center;gap:8px;box-sizing:border-box;border:1px solid rgba(255,255,255,.2);border-radius:12px;padding:0 22px;background:rgba(255,255,255,.1);color:#fff;text-decoration:none;white-space:nowrap;transition:background .15s}
 #hi-sticky .hi-sticky-tel:hover{background:rgba(255,255,255,.16)}
 #hi-sticky .hi-sticky-tel b{font:700 1.05rem P,sans-serif;letter-spacing:-.02em}
 #hi-sticky .hi-sticky-tel small{font:700 1.05rem P,sans-serif;letter-spacing:-.01em;color:#fff;white-space:nowrap}
}
`;

  var HTML = ''
    + '<dialog id="hi-consult" class="hic" aria-labelledby="hic-heading">'
    + '  <div class="hic-top">'
    + '    <h2 id="hic-heading" class="hic-brand">Hi<span>-</span>Lease <em>무료 상담</em></h2>'
    + '    <button type="button" class="hic-close" id="hic-close" aria-label="상담 창 닫기">✕</button>'
    + '  </div>'
    + '  <form class="hic-body" id="hic-form" novalidate>'
    + '    <h3 class="hic-title">무료 상담 신청</h3>'
    + '    <p class="hic-reassure">상담 신청만으로 계약이 진행되지 않습니다.</p>'
    + '    <label class="hic-field" for="hic-name"><span>고객명</span>'
    + '      <input id="hic-name" name="name" type="text" maxlength="30" autocomplete="name" placeholder="이름을 입력해 주세요">'
    + '    </label>'
    + '    <label class="hic-field" for="hic-phone"><span>휴대폰 번호</span>'
    + '      <input id="hic-phone" name="phone" type="tel" inputmode="numeric" maxlength="13" autocomplete="tel" placeholder="010-0000-0000">'
    + '    </label>'
    + '    <label class="hic-field" for="hic-vehicle"><span>희망 차종</span>'
    + '      <input id="hic-vehicle" name="vehicle" type="text" maxlength="60" placeholder="희망 차종 (비워두면 미정으로 접수돼요)">'
    + '    </label>'
    + '    <div class="hic-consent-row">'
    + '      <label class="hic-consent" for="hic-consent"><input type="checkbox" id="hic-consent"><span>개인정보 수집 및 이용 동의 (필수)</span></label>'
    + '      <button type="button" class="hic-more" id="hic-more" aria-expanded="false" aria-controls="hic-policy">내용 보기 <span aria-hidden="true">⌄</span></button>'
    + '    </div>'
    + '    <div class="hic-policy" id="hic-policy" hidden>'
    + '      <p>수집 항목: 고객명, 휴대폰 번호, 희망 차종</p>'
    + '      <p>수집 목적: 무료 상담 및 차량 조건 안내</p>'
    + '      <p>보유 기간: 상담 신청일로부터 30일</p>'
    + '      <p>동의를 거부하면 상담 신청이 어려워요.</p>'
    + '      <button type="button" class="hic-policy-link" id="hic-privacy-open" hidden>개인정보처리방침 자세히 보기 →</button>'
    + '    </div>'
    + '    <p class="hic-error" id="hic-error" role="alert"></p>'
    + '    <p class="hic-fallback" id="hic-fallback" hidden><a id="hic-fallback-link" href="#">상담 페이지에서 이어서 신청하기 →</a></p>'
    + '    <button type="submit" class="hic-submit" id="hic-submit">무료 상담 신청하기</button>'
    + '    <p class="hic-secure">회원가입이나 로그인 없이 신청할 수 있습니다.</p>'
    + '    <p class="hic-foot">Hi-Lease 하이리스 · 대표전화 <a href="tel:15990258">1599-0258</a></p>'
    + '  </form>'
    + '  <div class="hic-done" id="hic-done" hidden>'
    + '    <div class="hic-done-icon" aria-hidden="true"><svg viewBox="0 0 24 24" width="30" height="30" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></div>'
    + '    <h3>무료 상담 신청이 완료됐어요!</h3>'
    + '    <p>담당 어드바이저가 빠르게 연락드릴게요.</p>'
    + '    <button type="button" class="hic-submit" id="hic-done-close">닫기</button>'
    + '  </div>'
    + '</dialog>'
    + '<div id="hi-sticky" class="hi-sticky" role="region" aria-label="빠른 상담">'
    + '  <span class="hi-sticky-note">상담 신청만으로 계약이 진행되지 않습니다.</span>'
    + '  <button type="button" class="hi-sticky-consult" id="hi-sticky-consult">무료 상담 신청</button>'
    + '  <a href="tel:1599-0258" class="hi-sticky-tel" id="hi-sticky-tel" aria-label="전화 상담 1599-0258"><b>전화</b><small>1599-0258</small></a>'
    + '</div>';

  function init(){
    var style = document.createElement("style");
    style.id = "hi-consult-style";
    style.textContent = CSS;
    document.head.appendChild(style);

    var holder = document.createElement("div");
    holder.innerHTML = HTML;
    var dialog = holder.querySelector("#hi-consult");
    var stickyBar = holder.querySelector("#hi-sticky");
    document.body.appendChild(dialog);
    if(stickyBar) document.body.appendChild(stickyBar);

    /* 카카오톡 상담 버튼 — 하단 상담바(무료 상담 신청 ↔ 전화 사이), 상담 팝업(안내 문구 ↔ 고객명 입력란 사이) */
    if(stickyBar){
      var stickyKakao = window.hiKakaoButton("sticky_bar", "카톡 상담", "hi-sticky-kakao");
      var stickyTelRef = stickyBar.querySelector("#hi-sticky-tel");
      if(stickyKakao && stickyTelRef) stickyBar.insertBefore(stickyKakao, stickyTelRef);
    }
    var modalKakao = window.hiKakaoButton("consult_modal", "카카오톡 상담하기", "hic-kakao");
    if(modalKakao){
      var reassureEl = dialog.querySelector(".hic-reassure");
      if(reassureEl) reassureEl.insertAdjacentElement("afterend", modalKakao);
    }

    var form = document.getElementById("hic-form");
    var nameInput = document.getElementById("hic-name");
    var phoneInput = document.getElementById("hic-phone");
    var vehicleInput = document.getElementById("hic-vehicle");
    var consent = document.getElementById("hic-consent");
    var errorEl = document.getElementById("hic-error");
    var fallbackEl = document.getElementById("hic-fallback");
    var fallbackLink = document.getElementById("hic-fallback-link");
    var submitBtn = document.getElementById("hic-submit");
    var doneEl = document.getElementById("hic-done");
    var policyEl = document.getElementById("hic-policy");
    var moreBtn = document.getElementById("hic-more");
    var privacyOpenBtn = document.getElementById("hic-privacy-open");
    var privacy = document.getElementById("hi-privacy");
    if(privacyOpenBtn) privacyOpenBtn.hidden = false;

    var state = { leadId: "", sending: false, trigger: "", utm: null, started: false, submitted: false };
    var ABANDON_KEY = "hi_ev_abandon_sent_" + sessionId;
    var pageViewSent = false;

    function defaultCampaign(){ return defaultCampaignName(); }

    function utmFrom(href, trigger){
      var out = { utm_source: "", utm_medium: "", utm_campaign: "", utm_content: "" };
      var incoming = new URLSearchParams(location.search);
      for(var k in out){ if(incoming.get(k)) out[k] = incoming.get(k); }
      if(href){
        try{
          var u = new URL(href, location.href);
          for(var j in out){ if(!out[j] && u.searchParams.get(j)) out[j] = u.searchParams.get(j); }
        }catch(e){}
      }
      if(!out.utm_source) out.utm_source = "hilease";
      if(!out.utm_medium) out.utm_medium = "website";
      if(!out.utm_campaign) out.utm_campaign = defaultCampaign();
      if(!out.utm_content) out.utm_content = trigger || "header";
      return out;
    }

    function makeId(){
      try{ if(window.crypto && typeof window.crypto.randomUUID === "function") return window.crypto.randomUUID(); }catch(err){}
      return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, function(c){
        var r = Math.random() * 16 | 0;
        return (c === "x" ? r : (r & 3 | 8)).toString(16);
      });
    }

    function buildConsultUrl(vehicle){
      var out = new URLSearchParams();
      out.set("utm_source", state.utm.utm_source || "hilease");
      out.set("utm_medium", state.utm.utm_medium || "website");
      out.set("utm_campaign", state.utm.utm_campaign || "brand_site");
      out.set("utm_content", state.utm.utm_content || state.trigger || "header");
      if(vehicle) out.set("vehicle", vehicle);
      return CONSULT_BASE + "?standalone=1&" + out.toString();
    }

    function closeMenu(){
      try{
        if(typeof window.toggle === "function"){ window.toggle(false); return; }
      }catch(e){}
      try{
        var nav = document.querySelector("header nav") || document.querySelector("nav");
        if(nav) nav.classList.remove("open");
        var menu = document.getElementById("menu");
        if(menu){ menu.setAttribute("aria-expanded", "false"); menu.textContent = "☰"; }
      }catch(e){}
    }

    function syncDialogState(){
      try{
        var anyOpen = !!document.querySelector("dialog[open]");
        document.documentElement.classList.toggle("hi-dialog-open", anyOpen);
      }catch(e){}
    }

    function openPrivacy(){
      closeMenu();
      if(!privacy){
        var opened = null;
        try{ opened = window.open('/#hi-privacy', '_blank'); }catch(e){}
        if(opened){ try{ opened.opener = null; }catch(e){} }
        else{
          var a = document.createElement('a');
          a.href = '/#hi-privacy'; a.target = '_blank'; a.rel = 'noopener';
          document.body.appendChild(a); a.click(); a.remove();
        }
        return;
      }
      if(typeof privacy.showModal === "function"){ if(!privacy.open) privacy.showModal(); }
      else privacy.setAttribute("open", "");
      syncDialogState();
    }

    function openConsult(vehicle, trigger, href, automatic){
      state.trigger = trigger || "header";
      state.utm = utmFrom(href, state.trigger);
      activeUtm = state.utm;
      state.leadId = "";
      state.sending = false;
      state.started = false;
      state.submitted = false;
      errorEl.textContent = "";
      fallbackEl.hidden = true;
      nameInput.value = "";
      phoneInput.value = "";
      vehicleInput.value = String(vehicle || "").slice(0, 60);
      consent.checked = false;
      doneEl.hidden = true;
      form.hidden = false;
      policyEl.hidden = true;
      moreBtn.setAttribute("aria-expanded", "false");
      submitBtn.disabled = false;
      submitBtn.textContent = "무료 상담 신청하기";
      closeMenu();
      if(typeof dialog.showModal === "function"){ if(!dialog.open) dialog.showModal(); }
      else dialog.setAttribute("open", "");
      syncDialogState();
      window.hiTrackEvent("FormOpen", { content_name: state.trigger });
      if(!automatic) sendEvent("CtaClick", { triggerLocation: state.trigger, vehicleLabel: String(vehicle || "").slice(0, 80) });
      sendEvent("FormOpen", { triggerLocation: state.trigger, vehicleLabel: String(vehicle || "").slice(0, 80) });
      if(vehicle) window.hiTrackVehicleView(vehicle, state.trigger);
      dialog.scrollTop = 0;
      if(window.matchMedia && window.matchMedia("(min-width:801px)").matches){
        setTimeout(function(){ try{ nameInput.focus({ preventScroll: true }); }catch(e){} }, 30);
      }
    }
    window.hiOpenConsult = openConsult;

    // A direct-consult link opens once. Keep attribution when dismissing the form.
    function openDirectConsult(){
      if(!/^\/(index\.html)?$/.test(location.pathname) || !/^#consult(?:\?|$)/.test(location.hash)) return;
      var params = new URLSearchParams(location.hash.slice("#consult?".length));
      var vehicle = (params.get("vehicle") || "").slice(0,60);
      try{ history.replaceState(history.state, "", location.pathname + location.search); }catch(err){}
      if(!dialog.open) openConsult(vehicle, "direct_link", "", true);
    }
    window.addEventListener("hashchange", openDirectConsult);

    dialog.addEventListener("click", function(e){
      if(e.target === dialog){ dialog.close(); return; }
      if(e.target.closest("#hic-close") || e.target.closest("#hic-done-close")){ dialog.close(); return; }
      if(e.target.closest("#hic-more")){
        var open = policyEl.hidden;
        policyEl.hidden = !open;
        moreBtn.setAttribute("aria-expanded", String(open));
        return;
      }
      if(e.target.closest("#hic-privacy-open")){ e.preventDefault(); openPrivacy(); return; }
    });

    phoneInput.addEventListener("input", function(){
      var d = phoneInput.value.replace(/\D/g, "").slice(0, 11);
      phoneInput.value = d.length < 4 ? d : d.length < 8 ? d.slice(0, 3) + "-" + d.slice(3) : d.slice(0, 3) + "-" + d.slice(3, 7) + "-" + d.slice(7);
    });

    /* FormStart: 첫 입력 상호작용 1회 */
    form.addEventListener("input", function(e){
      if(state.started) return;
      var t = e.target;
      if(!t || !t.closest || !t.closest("#hic-form")) return;
      state.started = true;
      sendEvent("FormStart", { triggerLocation: state.trigger });
    });

    function maybeAbandon(opts){
      if(!state.started || state.submitted) return;
      try{
        if(sessionStorage.getItem(ABANDON_KEY)) return;
        sessionStorage.setItem(ABANDON_KEY, "1");
      }catch(e){}
      state.started = false;
      sendEvent("FormAbandon", { triggerLocation: state.trigger }, opts);
    }

    form.addEventListener("submit", function(e){
      e.preventDefault();
      if(state.sending) return;
      var name = nameInput.value.trim();
      if(!name){ errorEl.textContent = "고객명을 입력해 주세요."; sendEvent("FormError", { errorCode: "EMPTY_NAME", triggerLocation: state.trigger }); nameInput.focus(); return; }
      if(!/^010-\d{4}-\d{4}$/.test(phoneInput.value)){ errorEl.textContent = "휴대폰 번호를 정확히 입력해 주세요. (예: 010-1234-5678)"; sendEvent("FormError", { errorCode: "INVALID_PHONE", triggerLocation: state.trigger }); phoneInput.focus(); return; }
      if(!consent.checked){ errorEl.textContent = "개인정보 수집 및 이용에 동의해 주세요."; sendEvent("FormError", { errorCode: "NO_CONSENT", triggerLocation: state.trigger }); consent.focus(); return; }
      var vehicle = vehicleInput.value.trim().replace(/\s+/g, " ").slice(0, 60) || "미정";
      errorEl.textContent = "";
      fallbackEl.hidden = true;
      if(!state.leadId) state.leadId = makeId();
      var payload = {
        id: state.leadId,
        name: name,
        phone: phoneInput.value,
        vehicle: vehicle,
        creditScoreBand: "",
        consent: true,
        source: (state.utm.utm_source || "hilease").slice(0, 40),
        campaign: (state.utm.utm_campaign || state.utm.utm_content || "brand_site").slice(0, 80),
        sessionId: sessionId,
        landingPath: landingPath,
        triggerLocation: state.trigger,
        utm_medium: (state.utm.utm_medium || "website").slice(0, 40),
        utm_content: (state.utm.utm_content || state.trigger || "").slice(0, 80),
        isTest: IS_TEST,
        trap: ""
      };
      state.sending = true;
      submitBtn.disabled = true;
      submitBtn.textContent = "접수 중…";
      fetch(LEAD_API, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      }).then(function(res){
        return res.json().catch(function(){ return {}; }).then(function(data){ return { ok: res.ok, data: data }; });
      }).then(function(result){
        if(!result.ok || !result.data || result.data.success !== true){
          sendEvent("FormError", { errorCode: "SERVER_ERROR", triggerLocation: state.trigger });
          var srvErr = new Error((result.data && result.data.error) || "상담 신청을 접수하지 못했습니다. 잠시 후 다시 시도해 주세요.");
          srvErr.hiTracked = true;
          throw srvErr;
        }
        state.sending = false;
        state.submitted = true;
        submitBtn.disabled = false;
        submitBtn.textContent = "무료 상담 신청하기";
        form.hidden = true;
        doneEl.hidden = false;
        window.hiTrackLead(phoneInput.value, { source: "consult_modal", vehicle: vehicle, trigger: state.trigger, eventID: state.leadId });
      }).catch(function(err){
        state.sending = false;
        submitBtn.disabled = false;
        submitBtn.textContent = "무료 상담 신청하기";
        if(!(err && err.hiTracked)) sendEvent("FormError", { errorCode: "NETWORK_ERROR", triggerLocation: state.trigger });
        var msg = (err && err.message && !/failed to fetch|networkerror|load failed|fetch/i.test(err.message)) ? err.message : "";
        errorEl.textContent = msg || "상담 신청을 접수하지 못했습니다. 잠시 후 다시 시도해 주세요.";
        fallbackLink.href = buildConsultUrl(vehicle);
        fallbackEl.hidden = false;
      });
    });

    if(privacy){
      privacy.addEventListener("click", function(e){
        if(e.target === privacy || (e.target.closest && e.target.closest("[data-hi-privacy-close]"))) privacy.close();
      });
    }

    document.addEventListener("close", syncDialogState, true);
    dialog.addEventListener("close", syncDialogState);
    dialog.addEventListener("close", function(){ maybeAbandon(); });
    window.addEventListener("pagehide", function(){ if(dialog.open) maybeAbandon({ keepalive: true }); });
    if(privacy) privacy.addEventListener("close", syncDialogState);
    if(window.MutationObserver){
      try{
        new MutationObserver(syncDialogState).observe(document.body, { subtree: true, attributes: true, attributeFilter: ["open"] });
      }catch(e){}
    }
    syncDialogState();

    /* ===== 하단 고정 상담 바 (모바일 ≤800px / PC ≥801px 공용) ===== */
    if(stickyBar){
      var stickyConsult = stickyBar.querySelector("#hi-sticky-consult");
      var stickyTel = stickyBar.querySelector("#hi-sticky-tel");
      if(stickyConsult){
        stickyConsult.addEventListener("click", function(e){
          e.preventDefault();
          openConsult("", "sticky_bar", "");
        });
      }
      if(stickyTel){
        stickyTel.addEventListener("click", function(){
          window.hiTrackEvent("PhoneClick", { location: "sticky_bar", phone: "1599-0258" });
        });
      }
    }
    var footTel = dialog.querySelector(".hic-foot a[href^=\"tel:\"]");
    if(footTel){
      footTel.addEventListener("click", function(){
        window.hiTrackEvent("PhoneClick", { location: "consult_modal", phone: "1599-0258" });
      });
    }

    /* PageView: 페이지당 1회 */
    if(!pageViewSent){ pageViewSent = true; sendEvent("PageView", {}); }
    openDirectConsult();

    document.addEventListener("click", function(e){
      var t = e.target;
      if(!t || !t.closest) return;
      if(dialog.contains(t)) return;
      if(e.defaultPrevented) return;
      var pb = t.closest("[data-hi-privacy-open]");
      if(pb){ e.preventDefault(); openPrivacy(); return; }
      var card = t.closest("[data-quiz-car]");
      if(card){
        e.preventDefault();
        openConsult(card.getAttribute("data-quiz-car") || "", card.getAttribute("data-quiz-trigger") || "price", card.getAttribute("data-consult-href") || "");
        return;
      }
      var dataLink = t.closest("a[data-link]");
      if(dataLink){
        e.preventDefault();
        openConsult("", dataLink.getAttribute("data-link") || "header", dataLink.getAttribute("href") || "");
        return;
      }
      var anchor = t.closest('a[href*="hilease-consultation.blackpetal131072.chatgpt.site/mobile/consult"]');
      if(anchor){
        e.preventDefault();
        var vehicle = "", trigger = "", href = anchor.href || "";
        try{
          var u = new URL(href);
          vehicle = u.searchParams.get("vehicle") || "";
          trigger = u.searchParams.get("utm_content") || anchor.getAttribute("data-link") || "car";
        }catch(err){}
        openConsult(vehicle, trigger, href);
      }
    }, true);
  }

  if(document.body) init();
  else document.addEventListener("DOMContentLoaded", init, { once: true });
})();
