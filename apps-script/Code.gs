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
  if (p.path === 'full') folder.createFile(Utilities.newBlob(tk20_(p.deps.map(function (d) { d.payer = m.name; d.payerMst = m.mst; return d; })), 'application/msword', 'To khai 20-DKT-TH - ' + id + '.doc'));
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

function tk20_(deps) {
  var H1 = ['STT', 'Họ và tên người phụ thuộc', 'Ngày, tháng, năm sinh', 'Quốc tịch', 'Số định danh cá nhân', 'Số Hộ chiếu', 'Ngày cấp Hộ chiếu', 'Nơi cấp Hộ chiếu', 'Địa chỉ thường trú', 'Nơi ở hiện tại', 'Quan hệ với người nộp thuế',
    'Tên cá nhân có thu nhập', 'Mã số thuế của cá nhân có thu nhập', 'NPT mất năng lực hành vi dân sự', 'NPT là người khuyết tật', 'Tỷ lệ suy giảm khả năng lao động của NPT (%)', 'Thu nhập bình quân tháng trong năm của NPT (đồng)', 'Thời điểm bắt đầu tính giảm trừ (tháng/năm)', 'Thời điểm kết thúc tính giảm trừ (tháng/năm)'];
  var H2 = H1.slice(0, 3).concat(['Mã số thuế'], H1.slice(3));
  var tbl = function (H, R) { return '<table class="t"><tr>' + H.map(function (x) { return '<th>' + x + '</th>'; }).join('') + '</tr><tr>' + H.map(function (x, k) { return '<td>(' + (k + 1) + ')</td>'; }).join('') + '</tr>' + R.join('') + '</table>'; };
  var n1 = deps.filter(function (d) { return d.kind === 'new'; }), n2 = deps.filter(function (d) { return d.kind === 'change'; });
  var r1 = n1.map(function (d, k) { return tr_([k + 1, d.name, d.dob, d.nat, d.id, d.pp, d.ppDate, d.ppPlace, d.addr, d.curr, d.rel, d.payer, d.payerMst, d.nlhv, d.kt, d.tl, d.inc, d.from, d.to], 1); });
  var r2 = n2.map(function (d, k) { return tr_([k + 1, d.name, d.dob, d.mstNpt, d.nat, d.id, d.pp, d.ppDate, d.ppPlace, d.addr, d.curr, d.rel, d.payer, d.payerMst, d.nlhv, d.kt, d.tl, d.inc, d.from, d.to], 1); });
  var b = head_('20-ĐKT-TH', 'Kèm theo Thông tư số 90/2026/TT-BTC ngày 30 tháng 6 năm 2026 của Bộ trưởng Bộ Tài chính') +
    '<p style="text-align:center;margin-top:10pt;font-size:14pt"><b>TỜ KHAI ĐĂNG KÝ THUẾ</b></p><p style="text-align:center"><b>Tổng hợp người phụ thuộc của cá nhân có thu nhập từ tiền lương, tiền công</b></p>' +
    '<p style="text-align:center"><i>(Dùng cho cơ quan chi trả thu nhập đăng ký, thay đổi thông tin cho người phụ thuộc có ủy quyền)</i></p>' +
    '<p style="margin-top:6pt">1. Tên cơ quan chi trả thu nhập: <b>' + CFG.COMPANY_LEGAL + '</b></p><p>2. Mã số thuế: <b>' + CFG.COMPANY_MST + '</b></p>' +
    '<p>3. Thông tin về người phụ thuộc (NPT) và thông tin đăng ký giảm trừ gia cảnh như sau:</p>' +
    '<p style="margin-top:4pt"><b>3.1. Người phụ thuộc chưa có MST, đăng ký thuế, đăng ký giảm trừ gia cảnh lần đầu</b></p>' + tbl(H1, r1) +
    '<p style="margin-top:6pt"><b>3.2. Người phụ thuộc đã có MST, thay đổi thông tin đăng ký thuế hoặc thay đổi thông tin giảm trừ gia cảnh</b></p>' + tbl(H2, r2) +
    '<p style="margin-top:6pt">Tôi cam đoan số liệu khai trên là đúng và chịu trách nhiệm trước pháp luật về những số liệu đã khai./.</p>' +
    sign_('NGƯỜI NỘP THUẾ hoặc ĐẠI DIỆN HỢP PHÁP CỦA NGƯỜI NỘP THUẾ');
  return word_('Tờ khai 20-ĐKT-TH', b);
}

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
  var f = sub_('Tờ khai tổng hợp').createFile(Utilities.newBlob(html, 'application/msword', name + ' - ' + Utilities.formatDate(new Date(), CFG.TZ, 'yyyy-MM-dd HHmm') + '.doc'));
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
