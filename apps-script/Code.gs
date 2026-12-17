/**
 * Sondax Travel – nơi nhận hồ sơ đăng ký thuế (MST & người phụ thuộc)
 * Gắn vào một Google Sheet: Tiện ích mở rộng → Apps Script → dán toàn bộ file này.
 * Hướng dẫn triển khai: xem README.md trong kho mã.
 */
var CFG = {
  HR_EMAIL: 'hr@sondaxtravel.com',
  COMPANY_LEGAL: 'Công ty TNHH Tư vấn Thương mại và Du lịch Hòa Bình', // tên pháp lý – dùng trên tờ khai
  COMPANY: 'Sondax Travel',       // tên thương hiệu
  COMPANY_MST: '0106379518',
  TAX_OFFICE: 'Cục Thuế thành phố Hà Nội',
  PLACE: 'Hà Nội',
  ROOT_FOLDER: 'Sondax - Hồ sơ đăng ký thuế',
  TZ: 'Asia/Ho_Chi_Minh'
};

var MST_HEAD = ['Mã hồ sơ', 'Thời gian gửi', 'Loại', 'Mã NV', 'Phòng ban', 'Họ và tên', 'MST đang dùng (nếu thay đổi)', 'Ngày sinh', 'Giới tính', 'Quốc tịch', 'Số định danh cá nhân',
  'Số hộ chiếu', 'Ngày cấp HC', 'Nơi cấp HC', 'Thường trú: số nhà, đường', 'Thường trú: xã, phường', 'Thường trú: tỉnh, TP', 'Thường trú: quốc gia',
  'Hiện tại: số nhà, đường', 'Hiện tại: xã, phường', 'Hiện tại: tỉnh, TP', 'Điện thoại', 'Email', 'Thư mục hồ sơ', 'Trạng thái (HR ghi)'];
var NPT_HEAD = ['Mã hồ sơ', 'Thời gian gửi', 'Trường hợp', 'NLĐ: họ tên', 'NLĐ: MST', 'NLĐ: điện thoại', 'NLĐ: email', 'Mã NV', 'Phòng ban',
  'NPT: họ tên', 'NPT: ngày sinh', 'NPT: MST', 'Quốc tịch', 'Số định danh cá nhân', 'Số hộ chiếu', 'Ngày cấp HC', 'Nơi cấp HC', 'Địa chỉ thường trú', 'Nơi ở hiện tại',
  'Quan hệ', 'Mất NLHVDS', 'Khuyết tật', 'Tỷ lệ suy giảm KNLĐ (%)', 'Thu nhập BQ tháng (đồng)', 'Bắt đầu giảm trừ', 'Kết thúc giảm trừ', 'Tệp đính kèm', 'Thư mục hồ sơ', 'Trạng thái (HR ghi)'];

/* ================= Cài đặt (chạy 1 lần) ================= */
function caiDat() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var P = PropertiesService.getScriptProperties();
  P.setProperty('SHEET_ID', ss.getId());
  sheet_(ss, 'MST', MST_HEAD); sheet_(ss, 'NPT', NPT_HEAD);
  var root = root_();
  MailApp.getRemainingDailyQuota();
  console.log('Đã cài đặt xong. Thư mục lưu hồ sơ: ' + root.getUrl());
  ss.toast('Đã cài đặt xong. Bước tiếp theo: Triển khai → Tùy chọn triển khai mới → Ứng dụng web.', 'Sondax HR', 15);
}
function onOpen() {
  SpreadsheetApp.getUi().createMenu('Sondax HR')
    .addItem('Xuất tờ khai 05 – Đăng ký lần đầu (Word)', 'xuat05Moi')
    .addItem('Xuất tờ khai 05 – Thay đổi thông tin (Word)', 'xuat05ThayDoi')
    .addItem('Xuất tờ khai 20-ĐKT-TH (Word)', 'xuat20')
    .addSeparator().addItem('Cài đặt lần đầu', 'caiDat').addToUi();
}
function sheet_(ss, name, head) {
  var sh = ss.getSheetByName(name) || ss.insertSheet(name);
  if (sh.getLastRow() === 0) {
    sh.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold').setBackground('#DBEAFE').setWrap(true);
    sh.setFrozenRows(1); sh.getRange(2, 1, 999, head.length).setNumberFormat('@');
  }
  return sh;
}
function ss_() { var id = PropertiesService.getScriptProperties().getProperty('SHEET_ID'); return id ? SpreadsheetApp.openById(id) : SpreadsheetApp.getActiveSpreadsheet(); }
function root_() {
  var P = PropertiesService.getScriptProperties(), id = P.getProperty('ROOT_ID');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) {} }
  var f = DriveApp.createFolder(CFG.ROOT_FOLDER); P.setProperty('ROOT_ID', f.getId()); return f;
}
function sub_(name) { var r = root_(), it = r.getFoldersByName(name); return it.hasNext() ? it.next() : r.createFolder(name); }

/* ================= Nhận hồ sơ ================= */
function doGet() { return out_({ ok: true, service: 'sondax-dang-ky-thue' }); }

function doPost(e) {
  try {
    var p = JSON.parse(e.postData.contents);
    if (p.hp) return out_({ ok: true, id: 'OK' });                       // bẫy spam
    if (p.kind !== 'MST' && p.kind !== 'NPT') throw new Error('Loại hồ sơ không hợp lệ');
    if ((p.files || []).length > 40) throw new Error('Quá nhiều tệp đính kèm');
    var lock = LockService.getScriptLock(); lock.waitLock(30000);
    var id;
    try { id = nextId_(p.kind); } finally { lock.releaseLock(); }
    var who = p.kind === 'MST' ? p.data.name : p.me.name;
    var folder = sub_(p.kind === 'MST' ? 'Mã số thuế' : 'Người phụ thuộc').createFolder(id + ' - ' + clean_(who));
    (p.files || []).forEach(function (f) {
      var bytes = Utilities.base64Decode(f.data);
      folder.createFile(Utilities.newBlob(bytes, f.mimeType, clean_((f.tag ? f.tag + ' - ' : '') + f.name)));
    });
    var now = Utilities.formatDate(new Date(), CFG.TZ, 'dd/MM/yyyy HH:mm');
    if (p.kind === 'MST') saveMst_(id, now, p, folder); else saveNpt_(id, now, p, folder);
    return out_({ ok: true, id: id });
  } catch (err) {
    console.error(err);
    return out_({ ok: false, error: String(err && err.message || err) });
  }
}
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function clean_(s) { return String(s || '').replace(/[\\/:*?"<>|#%]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 120) || 'khong-ten'; }
function nextId_(kind) {
  var P = PropertiesService.getScriptProperties(), y = Utilities.formatDate(new Date(), CFG.TZ, 'yyyy'), k = 'SEQ_' + kind + '_' + y;
  var n = Number(P.getProperty(k) || 0) + 1; P.setProperty(k, String(n));
  return kind + '-' + y + '-' + ('000' + n).slice(-4);
}
function put_(sh, row) { var r = sh.getLastRow() + 1; sh.getRange(r, 1, 1, row.length).setNumberFormat('@').setValues([row.map(function (x) { return x == null ? '' : String(x); })]); }

function saveMst_(id, now, p, folder) {
  var d = p.data, sh = sheet_(ss_(), 'MST', MST_HEAD);
  put_(sh, [id, now, d.typeTitle, d.emp, d.dept, d.name, d.mstOld, d.dob, d.sex, d.nat, d.id, d.pp, d.ppDate, d.ppPlace, d.a1, d.a2, d.a4, d.a5, d.b1, d.b2, d.b4, d.phone, d.email, folder.getUrl(), '']);
  folder.createFile(Utilities.newBlob(tk05_([d], d.type), 'application/msword', 'To khai 05-DK-TH-TCT - ' + id + '.doc'));
  mail_('[MST] ' + d.typeTitle + ' – ' + d.name + ' (' + id + ')', [
    ['Mã hồ sơ', id], ['Thủ tục', d.typeTitle], ['Họ và tên', d.name], ['MST đang dùng', d.mstOld], ['Ngày sinh', d.dob], ['Số định danh', d.id || d.pp],
    ['Điện thoại', d.phone], ['Email', d.email], ['Mã NV / phòng ban', [d.emp, d.dept].filter(String).join(' · ')], ['Tệp đính kèm', String((p.files || []).length)]], folder);
}

function saveNpt_(id, now, p, folder) {
  var m = p.me, sh = sheet_(ss_(), 'NPT', NPT_HEAD);
  p.deps.forEach(function (d) {
    put_(sh, [id, now, d.kindTitle, m.name, m.mst, m.phone, m.email, m.emp, m.dept, d.name, d.dob, d.mstNpt, d.nat, d.id, d.pp, d.ppDate, d.ppPlace, d.addr, d.curr,
      d.rel, d.nlhv, d.kt, d.tl, d.inc, d.from, d.to, d.files, folder.getUrl(), '']);
  });
  if (p.uqWord) folder.createFile(Utilities.newBlob(p.uqWord, 'application/msword', 'Giay uy quyen 41-UQ-DKT - ' + id + '.doc'));
  if (p.bkWord) folder.createFile(Utilities.newBlob(p.bkWord, 'application/msword', 'Bang ke 07-XN-NPT-TNCN - ' + id + '.doc'));
  if (p.path === 'full') folder.createFile(tk20_(p.deps.map(function (d) { d.payer = m.name; d.payerMst = m.mst; return d; })).setName('To khai 20-DKT-TH - ' + id + '.docx'));
  mail_('[NPT] ' + m.name + ' – ' + p.deps.length + ' người phụ thuộc (' + id + ')', [
    ['Mã hồ sơ', id], ['Trường hợp', p.path === 'full' ? 'Đăng ký mới / thay đổi / ngừng giảm trừ' : 'Đã đăng ký tại đơn vị cũ'], ['Người lao động', m.name + ' · MST ' + m.mst],
    ['Điện thoại / email', m.phone + ' · ' + m.email], ['Mã NV / phòng ban', [m.emp, m.dept].filter(String).join(' · ')],
    ['Người phụ thuộc', p.deps.map(function (d) { return d.name + ' (' + d.rel + ', ' + d.kindTitle.toLowerCase() + ')'; }).join('<br>')],
    ['Cần nộp bản gốc', p.path === 'full' ? 'Giấy ủy quyền 41/UQ-ĐKT' + (p.bkWord ? ' + bảng kê 07/XN-NPT-TNCN' : '') + ' có chữ ký tay' : 'Không'],
    ['Tệp đính kèm', String((p.files || []).length)]], folder);
}

function mail_(subject, rows, folder) {
  var url = ss_().getUrl();
  var html = '<div style="font-family:Arial,sans-serif;font-size:14px;color:#14213D"><p>Có hồ sơ mới gửi qua cổng đăng ký thuế.</p><table style="border-collapse:collapse">' +
    rows.filter(function (r) { return r[1]; }).map(function (r) { return '<tr><td style="padding:4px 12px 4px 0;color:#475569;vertical-align:top">' + r[0] + '</td><td style="padding:4px 0"><b>' + r[1] + '</b></td></tr>'; }).join('') +
    '</table><p><a href="' + folder.getUrl() + '">Mở thư mục hồ sơ</a> · <a href="' + url + '">Mở bảng tổng hợp</a></p></div>';
  MailApp.sendEmail({ to: CFG.HR_EMAIL, subject: subject, htmlBody: html, name: 'Cổng đăng ký thuế Sondax' });
}

/* ================= Văn bản Word ================= */
function esc_(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
function today_() { var d = new Date(); return Utilities.formatDate(d, CFG.TZ, 'd') + ' tháng ' + Utilities.formatDate(d, CFG.TZ, 'M') + ' năm ' + Utilities.formatDate(d, CFG.TZ, 'yyyy'); }
function word_(title, body) {
  return '﻿<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:w="urn:schemas-microsoft-com:office:word" xmlns="http://www.w3.org/TR/REC-html40"><head><meta charset="utf-8"><title>' + title + '</title><style>' +
    '@page{size:841.9pt 595.3pt;margin:20mm 15mm 20mm 20mm}@page WordSection1{size:841.9pt 595.3pt;mso-page-orientation:landscape;margin:20mm 15mm 20mm 20mm;}div.WordSection1{page:WordSection1;}' +
    'body{font-family:"Times New Roman";font-size:13pt;color:#000;line-height:130%}p{margin:0;font-family:"Times New Roman"}td,th,span,b,i{font-family:"Times New Roman"}' +
    'table.t{border-collapse:collapse;width:100%}table.t th,table.t td{border:1px solid #000;padding:2pt 3pt;text-align:center;vertical-align:middle;font-size:10pt}' +
    'table.l{border-collapse:collapse;width:100%}table.l td{border:none;vertical-align:top}</style></head><body><div class="WordSection1">' + wordify_(body) + '</div></body></html>';
}
/* Đưa định dạng vào thẳng từng thẻ để Word/LibreOffice hiển thị đúng chuẩn */
  function wordify_(body) {
    var CELL = 'border:1px solid #000;padding:3pt;vertical-align:middle;text-align:center;font-family:\'Times New Roman\';font-size:9pt;line-height:120%;';
    var merge = function (tag, extra) {
      return function (m, attrs) {
        if (/style="/.test(attrs)) return '<' + tag + attrs.replace(/style="/, 'style="' + extra);
        return '<' + tag + ' style="' + extra + '"' + attrs;
      };
    };
    body = body.replace(/<table class="t"[\s\S]*?<\/table>/g, function (t) {
      return t.replace(/^<table class="t"/, '<table class="t" border="1" cellspacing="0" cellpadding="3" width="100%" style="border-collapse:collapse;width:100%"')
        .replace(/<td([^>]*)>/g, function (m, a) { return merge('td', CELL)(m, a) + '>'; })
        .replace(/<th([^>]*)>/g, function (m, a) { return merge('th', CELL + 'font-weight:bold;')(m, a) + '>'; });
    });
    body = body.replace(/<p class="b"([^>]*)>/g, function (m, a) { return merge('p', 'margin:6pt 0 0 0;text-indent:1cm;text-align:justify;font-family:\'Times New Roman\';font-size:13pt;')(m, a) + '>'; });
    body = body.replace(/<p(?![^>]*class="b")([^>]*)>/g, function (m, a) { return merge('p', 'margin:0;font-family:\'Times New Roman\';font-size:13pt;')(m, a) + '>'; });
    return body;
  }
function head_(code, tt) {
  return '<table class="l" width="100%" style="width:100%"><tr><td width="62%" style="width:62%;text-align:center"><p><b>CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</b></p><p><b>Độc lập - Tự do - Hạnh phúc</b></p></td>' +
    '<td style="text-align:center;font-size:11pt"><p>Mẫu số: <b>' + code + '</b></p><p><i>(' + tt + ')</i></p></td></tr></table>';
}
function sign_(who) {
  return '<table class="l" width="100%" style="margin-top:8pt;width:100%"><tr><td width="55%" style="width:55%"></td><td width="45%" style="text-align:center"><p><i>' + CFG.PLACE + ', ngày ' + today_() + '</i></p><p><b>' + who + '</b></p><p><i>(Ký, ghi rõ họ tên, đóng dấu (nếu có))</i></p></td></tr></table>';
}
function tr_(cells, nameCol) { return '<tr>' + cells.map(function (c, k) { return '<td' + (k === nameCol ? ' style="text-align:left"' : '') + '>' + esc_(c) + '</td>'; }).join('') + '</tr>'; }

function tk05_(rows, type) {
  var isNew = type !== 'change';
  var sub = ['Số định danh cá nhân', 'Số Hộ chiếu', 'Ngày cấp Hộ chiếu', 'Nơi cấp Hộ chiếu', 'Số nhà/ đường phố', 'Xã, phường', 'Quận, huyện', 'Tỉnh, thành phố', 'Quốc gia', 'Số nhà/ đường phố', 'Xã, phường', 'Quận, huyện', 'Tỉnh, thành phố'];
  var b = head_('05-ĐK-TH-TCT', 'Kèm theo Thông tư số 86/2024/TT-BTC ngày 23/12/2024 của Bộ trưởng Bộ Tài chính') +
    '<p style="text-align:center;margin-top:10pt;font-size:14pt"><b>TỜ KHAI ĐĂNG KÝ THUẾ</b></p><p style="text-align:center"><b>Tổng hợp của cá nhân có thu nhập từ tiền lương, tiền công</b></p>' +
    '<p style="text-align:center"><i>(Dùng cho cơ quan chi trả thu nhập đăng ký cho cá nhân có ủy quyền)</i></p>' +
    '<p style="text-align:center;margin-top:4pt">' + (isNew ? '☒' : '☐') + ' Đăng ký thuế &nbsp;&nbsp;&nbsp;&nbsp; ' + (isNew ? '☐' : '☒') + ' Thay đổi thông tin đăng ký thuế</p>' +
    '<p style="margin-top:6pt">1. Tên cơ quan chi trả thu nhập: <b>' + CFG.COMPANY_LEGAL + '</b></p><p>2. Mã số thuế: <b>' + CFG.COMPANY_MST + '</b></p><p>3. Cơ quan thuế quản lý: <b>' + CFG.TAX_OFFICE + '</b></p>' +
    '<p>4. Thông tin đăng ký thuế/thông tin thay đổi của cá nhân có ủy quyền như sau:</p>' +
    '<table class="t"><tr><th rowspan="2">STT</th><th rowspan="2">Họ và tên người nộp thuế</th><th rowspan="2">Mã số thuế - nếu có (ghi trong trường hợp thay đổi thông tin)</th><th rowspan="2">Ngày, tháng, năm sinh</th><th rowspan="2">Giới tính</th><th rowspan="2">Quốc tịch</th>' +
    '<th colspan="4">Số định danh cá nhân/Hộ chiếu</th><th colspan="5">Địa chỉ nơi thường trú</th><th colspan="4">Địa chỉ hiện tại</th><th rowspan="2">Điện thoại liên hệ</th><th rowspan="2">Email</th></tr>' +
    '<tr>' + sub.map(function (x) { return '<th>' + x + '</th>'; }).join('') + '</tr><tr>' + Array.apply(null, Array(21)).map(function (x, k) { return '<td>(' + (k + 1) + ')</td>'; }).join('') + '</tr>' +
    rows.map(function (d, k) { return tr_([k + 1, d.name, d.mstOld, d.dob, d.sex, d.nat, d.id, d.pp, d.ppDate, d.ppPlace, d.a1, d.a2, '', d.a4, d.a5, d.b1, d.b2, '', d.b4, d.phone, d.email], 1); }).join('') + '</table>' +
    '<p style="margin-top:6pt;text-align:justify">Tôi xin cam đoan những nội dung trong bản kê khai này là đúng theo thông tin đăng ký thuế/thông tin thay đổi của cá nhân đã ủy quyền và chịu trách nhiệm trước pháp luật về những nội dung đã kê khai./.</p>' +
    sign_('CƠ QUAN CHI TRẢ THU NHẬP hoặc ĐẠI DIỆN HỢP PHÁP CỦA CƠ QUAN CHI TRẢ THU NHẬP');
  return word_('Tờ khai 05-ĐK-TH-TCT', b);
}

/* Tờ khai 20-ĐKT-TH: điền thẳng vào file Word mẫu gốc (TT 90/2026) */
function tk20_(deps) {
  var vn = function (d) { return !!d.id; };   // NPT quốc tịch VN: không khai chỉ tiêu (6)–(10)
  var n1 = deps.filter(function (d) { return d.kind === 'new'; }), n2 = deps.filter(function (d) { return d.kind === 'change'; });
  var r1 = n1.map(function (d, k) { return [k + 1, d.name, d.dob, d.nat, d.id, d.pp, d.ppDate, d.ppPlace, vn(d) ? '' : d.addr, vn(d) ? '' : d.curr, d.rel, d.payer, d.payerMst, d.nlhv, d.kt, d.tl, d.inc, d.from, d.to]; });
  var r2 = n2.map(function (d, k) { return [k + 1, d.name, d.dob, d.mstNpt, d.nat, d.id, d.pp, d.ppDate, d.ppPlace, d.addr, d.curr, d.rel, d.payer, d.payerMst, d.nlhv, d.kt, d.tl, d.inc, d.from, d.to]; });
  return docxFill_(TPL_20, function (x) {
    x = x.replace('1. Tên cơ quan chi trả thu nhập:……………………', '1. Tên cơ quan chi trả thu nhập: ' + xesc_(CFG.COMPANY_LEGAL));
    x = x.replace('..., ngày... tháng…năm…', xesc_(CFG.PLACE + ', ngày ' + today_()));
    var T = tables_(x);
    var mst = String(CFG.COMPANY_MST).replace(/\D/g, '').split('');
    var mstTbl = mapCells_(T[1], function (tc, k) { return k >= 1 && k <= 10 && mst[k - 1] ? cellSet_(tc, mst[k - 1], 24) : tc; });
    var t3 = fillRows_(T[2], r1), t4 = fillRows_(T[3], r2);
    return x.replace(T[1], mstTbl).replace(T[2], t3).replace(T[3], t4);
  }, 'To khai 20-DKT-TH.docx');
}

/* ---------- Trợ giúp điền file Word (.docx) ---------- */
function xesc_(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function docxFill_(b64, fn, name) {
  var parts = Utilities.unzip(Utilities.newBlob(Utilities.base64Decode(b64), 'application/zip', 'tpl.zip'));
  var out = parts.map(function (b) {
    if (b.getName() !== 'word/document.xml') return b;
    return Utilities.newBlob(fn(b.getDataAsString('UTF-8')), 'application/xml', 'word/document.xml');
  });
  return Utilities.zip(out, name).setContentType('application/vnd.openxmlformats-officedocument.wordprocessingml.document');
}
function tables_(x) { return x.match(/<w:tbl>[\s\S]*?<\/w:tbl>/g) || []; }
function mapCells_(xml, fn) { var k = -1; return xml.replace(/<w:tc>[\s\S]*?<\/w:tc>/g, function (tc) { k++; return fn(tc, k); }); }
function cellSet_(tc, text, sz) {
  tc = tc.replace(/<w:r[ >][\s\S]*?<\/w:r>/g, '');
  text = String(text == null ? '' : text);
  var run = text === '' ? '' : '<w:r><w:rPr><w:rFonts w:ascii="Times New Roman" w:hAnsi="Times New Roman" w:cs="Times New Roman"/><w:sz w:val="' + sz + '"/><w:szCs w:val="' + sz + '"/></w:rPr><w:t xml:space="preserve">' + xesc_(text) + '</w:t></w:r>';
  var k = tc.lastIndexOf('</w:p>');
  return tc.slice(0, k) + run + tc.slice(k);
}
/* Giữ 2 dòng tiêu đề, thay các dòng mẫu (1, 2, …) bằng dữ liệu; không có dữ liệu thì giữ nguyên mẫu */
function fillRows_(tbl, data) {
  if (!data.length) return tbl;
  var rows = tbl.match(/<w:tr[ >][\s\S]*?<\/w:tr>/g);
  var tpl = rows[2].replace(/ w14:(paraId|textId)="[^"]*"/g, '').replace(/<w:lastRenderedPageBreak\/>/g, '');
  var body = data.map(function (vals) { return mapCells_(tpl, function (tc, k) { return cellSet_(tc, vals[k], 18); }); }).join('');
  var a = tbl.indexOf(rows[2]), last = rows[rows.length - 1], b = tbl.lastIndexOf(last) + last.length;
  return tbl.slice(0, a) + body + tbl.slice(b);
}

var TPL_20 = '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';

/* ================= Menu: xuất tờ khai tổng hợp ================= */
function pending_(name, head) {
  var sh = ss_().getSheetByName(name); if (!sh || sh.getLastRow() < 2) return { sh: sh, rows: [] };
  var v = sh.getRange(2, 1, sh.getLastRow() - 1, head.length).getDisplayValues(), st = head.length - 1, out = [];
  v.forEach(function (r, k) { if (!String(r[st]).trim()) out.push({ r: r, row: k + 2 }); });
  return { sh: sh, rows: out };
}
function finish_(sh, list, col, name, html) {
  var ui = SpreadsheetApp.getUi();
  if (!list.length) { ui.alert('Không có dòng nào cần xuất (cột "Trạng thái" đang để trống mới được xuất).'); return; }
  var stamp = ' - ' + Utilities.formatDate(new Date(), CFG.TZ, 'yyyy-MM-dd HHmm');
  var f = sub_('Tờ khai tổng hợp').createFile(typeof html === 'string' ? Utilities.newBlob(html, 'application/msword', name + stamp + '.doc') : html.setName(name + stamp + '.docx'));
  var a = ui.alert('Đã xuất ' + list.length + ' dòng', 'File Word: ' + f.getUrl() + '\n\nĐánh dấu các dòng này là "Đã lập tờ khai"?', ui.ButtonSet.YES_NO);
  if (a === ui.Button.YES) list.forEach(function (x) { sh.getRange(x.row, col).setValue('Đã lập tờ khai ' + Utilities.formatDate(new Date(), CFG.TZ, 'dd/MM/yyyy')); });
  ui.showModalDialog(HtmlService.createHtmlOutput('<p style="font-family:Arial">File đã lưu trong Drive:</p><p><a target="_blank" href="' + f.getUrl() + '">' + f.getName() + '</a></p>').setWidth(460).setHeight(140), 'Tờ khai tổng hợp');
}
function xuat05_(type) {
  var P = pending_('MST', MST_HEAD), title = type === 'new' ? 'Đăng ký thuế lần đầu' : 'Thay đổi thông tin đăng ký thuế';
  var list = P.rows.filter(function (x) { return x.r[2] === title; });
  var rows = list.map(function (x) { var r = x.r; return { name: r[5], mstOld: r[6], dob: r[7], sex: r[8], nat: r[9], id: r[10], pp: r[11], ppDate: r[12], ppPlace: r[13], a1: r[14], a2: r[15], a4: r[16], a5: r[17], b1: r[18], b2: r[19], b4: r[20], phone: r[21], email: r[22] }; });
  finish_(P.sh, list, MST_HEAD.length, 'To khai 05 - ' + (type === 'new' ? 'Dang ky' : 'Thay doi'), tk05_(rows, type));
}
function xuat05Moi() { xuat05_('new'); }
function xuat05ThayDoi() { xuat05_('change'); }
function xuat20() {
  var P = pending_('NPT', NPT_HEAD);
  var list = P.rows.filter(function (x) { return x.r[2] !== 'Đã đăng ký tại đơn vị cũ'; });
  var deps = list.map(function (x) { var r = x.r; return { kind: r[2] === 'Đăng ký lần đầu' ? 'new' : 'change', payer: r[3], payerMst: r[4], name: r[9], dob: r[10], mstNpt: r[11], nat: r[12], id: r[13], pp: r[14], ppDate: r[15], ppPlace: r[16], addr: r[17], curr: r[18], rel: r[19], nlhv: r[20], kt: r[21], tl: r[22], inc: r[23], from: r[24], to: r[25] }; });
  finish_(P.sh, list, NPT_HEAD.length, 'To khai 20-DKT-TH', tk20_(deps));
}
