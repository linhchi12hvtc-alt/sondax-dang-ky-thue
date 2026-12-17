/* Tạo PDF dạng văn bản (chữ thật, không phải ảnh chụp) cho giấy ủy quyền 41/UQ-ĐKT và bảng kê 07/XN-NPT-TNCN.
   Khổ A4, lề trên/dưới 20 mm, trái 30 mm, phải 15 mm; phông Times New Roman (Liberation Serif – cùng kích thước chữ); cỡ 13. */
(function () {
  var X = window.SDX, C = X.C;
  var MM = 2.8346;
  var W = 595.28 - 45 * MM;                      // bề rộng vùng chữ
  var DOTS = '........................................';
  var ZW = '\u200B';
  var brk = function (s) {                      // cho phép xuống dòng trong chuỗi dài không có dấu cách (email, số)
    s = String(s == null ? '' : s);
    if (/@/.test(s)) return s.replace(/([@._-])/g, '$1' + ZW);
    if (/^[0-9\-]{9,}$/.test(s)) return s.replace(/(\d{4})(?=\d)/g, '$1' + ZW);
    return s;
  };

  var libP = null;
  function load() {
    if (window.pdfMake && window.SDX_VFS) return Promise.resolve(window.pdfMake);
    if (!libP) {
      var one = function (src) { return new Promise(function (res, rej) { var s = document.createElement('script'); s.src = src; s.onload = res; s.onerror = rej; document.head.appendChild(s); }); };
      libP = one('assets/vendor/pdfmake.min.js?v=1').then(function () { return one('assets/vendor/vfs_tnr.js?v=1'); }).then(function () {
        pdfMake.vfs = window.SDX_VFS;
        pdfMake.fonts = { TNR: { normal: 'TNR-Regular.ttf', bold: 'TNR-Bold.ttf', italics: 'TNR-Italic.ttf', bolditalics: 'TNR-BoldItalic.ttf' } };
        return pdfMake;
      }, function (e) { libP = null; throw e; });
    }
    return libP;
  }

  /* ---------- Khối dùng chung ---------- */
  function head(code) {
    return [
      { columns: [{ width: '*', text: '' }, { width: 190, table: { widths: ['*'], body: [[{ text: [ 'Mẫu số: ', { text: code, bold: true }, '\n', { text: '(Kèm theo Thông tư số 90/2026/TT-BTC ngày 30 tháng 6 năm 2026 của Bộ trưởng Bộ Tài chính)', italics: true } ], alignment: 'center', fontSize: 11, margin: [4, 2, 4, 2] }]] } }] },
      { text: 'CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM', bold: true, fontSize: 13, alignment: 'center', margin: [0, 12, 0, 0] },
      { text: 'Độc lập - Tự do - Hạnh phúc', bold: true, fontSize: 14, alignment: 'center' },
      { canvas: [{ type: 'line', x1: (W - 165) / 2, y1: 1, x2: (W + 165) / 2, y2: 1, lineWidth: 0.7 }] }
    ];
  }
  var P = function (text, o) { return Object.assign({ text: text, alignment: 'justify', leadingIndent: 1 * 10 * MM, margin: [0, 6, 0, 0] }, o || {}); };
  function sign(who, note, name, date) {
    return { columns: [{ width: '*', text: '' }, { width: 250, unbreakable: true, alignment: 'center', margin: [0, 12, 0, 0], stack: [
      { text: C.PLACE + ', ngày ' + (date || X.today()), italics: true },
      { text: who, bold: true },
      { text: note, italics: true },
      { text: name || '', bold: true, margin: [0, 70, 0, 0] }
    ] }] };
  }
  function docs(list) {
    var l = list && list.length ? list : [DOTS + DOTS, DOTS + DOTS];
    return l.map(function (t, k) { return P((k + 1) + '. ' + t, { margin: [0, 0, 0, 0], alignment: 'left' }); });
  }
  function table(widths, headRows, rows, fs, heights) {
    var cell = function (t) { return { text: brk(t), fontSize: fs, alignment: 'center' }; };
    var body = headRows.concat(rows.map(function (r) { return r.map(function (c, k) { var x = cell(c); if (k === 0) x.alignment = 'left'; return x; }); }));
    return { margin: [0, 4, 0, 0], table: { headerRows: headRows.length, dontBreakRows: true, widths: widths, body: body, heights: heights || 'auto' },
      layout: { hLineWidth: function () { return 0.6; }, vLineWidth: function () { return 0.6; }, paddingLeft: function () { return 2.5; }, paddingRight: function () { return 2.5; }, paddingTop: function () { return 2; }, paddingBottom: function () { return 2; } } };
  }
  var th = function (t, fs, o) { return Object.assign({ text: t, bold: true, fontSize: fs, alignment: 'center' }, o || {}); };

  function docDef(content) {
    return {
      pageSize: 'A4', pageMargins: [30 * MM, 20 * MM, 15 * MM, 20 * MM],
      defaultStyle: { font: 'TNR', fontSize: 13, lineHeight: 1.15, color: '#000000' },
      header: function (page) { return page > 1 ? { text: String(page), alignment: 'center', fontSize: 13, margin: [0, 10 * MM, 0, 0] } : null; },
      content: content
    };
  }

  /* ---------- Giấy ủy quyền 41/UQ-ĐKT ---------- */
  function uq(d) {
    var A = d.rowsA || [], B = d.rowsB || [], R = d.rowsC || [];
    var ctx = ['Căn cứ Thông tư số 90/2026/TT-BTC, nay tôi ủy quyền cho ', { text: C.COMPANY_LEGAL, bold: true }, ', mã số thuế ', { text: C.COMPANY_MST, bold: true }, ' '];
    var c = head('41/UQ-ĐKT').concat([
      { text: 'GIẤY ỦY QUYỀN ĐĂNG KÝ THUẾ', bold: true, fontSize: 14, alignment: 'center', margin: [0, 18, 0, 0] },
      P(['Tên tôi là: ', { text: d.name || DOTS, bold: true }], { margin: [0, 12, 0, 0] }),
      P(['Mã số thuế đã được cấp: ', { text: d.mst || DOTS, bold: true }], { margin: [0, 0, 0, 0] })
    ]);
    if (A.length + B.length) {
      c.push(P('1. Đối với đăng ký thuế lần đầu của người nộp thuế, người phụ thuộc:', { bold: true, italics: true }));
      c.push(P(ctx.concat(['đăng ký thuế cho người phụ thuộc của tôi với các thông tin như sau:'])));
      if (A.length) {
        c.push(P({ text: 'a) Đối với cá nhân/người phụ thuộc là người có quốc tịch Việt Nam có thông tin trong Cơ sở dữ liệu quốc gia về dân cư:', italics: true }));
        c.push(table(['*', 48, 62, 52, 56, 52, 44, 44],
          [['Họ và tên', 'Ngày, tháng, năm sinh', 'Số định danh cá nhân', 'Điện thoại liên hệ', 'Email', 'Quan hệ của người phụ thuộc với cá nhân', 'Thời điểm bắt đầu tính giảm trừ (tháng/năm)', 'Thời điểm kết thúc tính giảm trừ (tháng/năm)'].map(function (t) { return th(t, 9); })],
          A.map(function (r) { return [r.name, r.dob, r.id, r.phone, r.email, r.rel, r.from, r.to]; }), 10));
      }
      if (B.length) {
        c.push(P({ text: 'b) Đối với cá nhân/người phụ thuộc là người có quốc tịch nước ngoài hoặc người có quốc tịch Việt Nam sinh sống tại nước ngoài:', italics: true }));
        var f = 7.5;
        c.push(table(['*', 34, 32, 34, 32, 32, 40, 40, 36, 40, 32, 30, 30],
          [[th('Họ và tên', f, { rowSpan: 2 }), th('Ngày, tháng, năm sinh', f, { rowSpan: 2 }), th('Quốc tịch', f, { rowSpan: 2 }), th('Thông tin Hộ chiếu', f, { colSpan: 3 }), {}, {}, th('Địa chỉ nơi thường trú', f, { rowSpan: 2 }), th('Địa chỉ hiện tại', f, { rowSpan: 2 }), th('Điện thoại liên hệ', f, { rowSpan: 2 }), th('Email', f, { rowSpan: 2 }), th('Quan hệ của người phụ thuộc với cá nhân', f, { rowSpan: 2 }), th('Thời điểm bắt đầu tính giảm trừ (tháng/năm)', f, { rowSpan: 2 }), th('Thời điểm kết thúc tính giảm trừ (tháng/năm)', f, { rowSpan: 2 })],
           [{}, {}, {}, th('Số', f), th('Ngày cấp', f), th('Nơi cấp', f), {}, {}, {}, {}, {}, {}, {}]],
          B.map(function (r) { return [r.name, r.dob, r.nat, r.pp, r.ppDate, r.ppPlace, r.addr, r.curr, r.phone, r.email, r.rel, r.from, r.to]; }), 8,
          function (i) { return i === 1 ? 58 : 'auto'; }));
      }
    }
    if (R.length) {
      c.push(P('2. Đối với thay đổi thông tin đăng ký thuế của người nộp thuế, người phụ thuộc:', { bold: true, italics: true }));
      c.push(P(ctx.concat(['đăng ký thay đổi thông tin đăng ký thuế cho người phụ thuộc của tôi với các thông tin như sau:'])));
      c.push(table(['*', 75, 85, 80, 80], [['Họ và tên', 'Mã số thuế', 'Chỉ tiêu', 'Thông tin đăng ký cũ', 'Thông tin đăng ký mới'].map(function (t) { return th(t, 9); })],
        R.map(function (r) { return [r.name, r.mst, r.field, r.old, r.neu]; }), 10));
    }
    c.push(P({ text: 'Hồ sơ, tài liệu đính kèm:', bold: true }));
    c = c.concat(docs(d.docs));
    c.push(P('Tôi hoàn toàn chịu trách nhiệm trước pháp luật về thông tin đăng ký thuế, đăng ký giảm trừ gia cảnh của người phụ thuộc của tôi trên giấy ủy quyền này./.'));
    c.push(sign('NGƯỜI ỦY QUYỀN', '(Ký, ghi rõ họ tên)', d.name, d.date));
    return docDef(c);
  }

  /* ---------- Bảng kê 07/XN-NPT-TNCN ---------- */
  function bk(d) {
    var c = head('07/XN-NPT-TNCN').concat([
      { text: 'BẢNG KÊ KHAI VỀ NGƯỜI PHẢI TRỰC TIẾP NUÔI DƯỠNG', bold: true, fontSize: 14, alignment: 'center', margin: [0, 18, 0, 0] },
      P('I. Thông tin chung', { bold: true }),
      P(['[1] Họ và tên người nộp thuế: ', { text: d.name || DOTS, bold: true }], { margin: [0, 3, 0, 0] }),
      P(['[2] Mã số thuế: ', { text: d.mst || DOTS, bold: true }], { margin: [0, 0, 0, 0] }),
      P(['[3] Nơi cấp: ', { text: d.noiCap || DOTS, bold: true }], { margin: [0, 0, 0, 0] }),
      P(['[4] Nơi ở hiện tại: ', { text: d.noiO || DOTS, bold: true }], { margin: [0, 0, 0, 0] }),
      P('Tôi kê khai những người phụ thuộc sau đây đang sống cùng tôi và tôi có nghĩa vụ nuôi dưỡng theo quy định tại điểm đ khoản 2 Điều 47 Nghị định số 253/2026/NĐ-CP quy định chi tiết một số điều và biện pháp để tổ chức, hướng dẫn thi hành Luật Thuế thu nhập cá nhân:'),
      table([22, '*', 50, 62, 46, 62, 40, 50],
        [['STT', 'Họ và tên người phụ thuộc', 'Ngày, tháng, năm sinh', 'Số định danh cá nhân/ Mã số thuế/ Hộ chiếu', 'Quan hệ với người nộp thuế', 'Nơi ở hiện tại của người phụ thuộc', 'Tỷ lệ suy giảm khả năng lao động (%)', 'Thu nhập bình quân tháng trong năm (đồng)'].map(function (t) { return th(t, 9); }),
         ['[5]', '[6]', '[7]', '[8]', '[9]', '[10]', '[11]', '[12]'].map(function (t) { return th(t, 9, { bold: false }); })],
        (d.rows || []).map(function (r, k) { return [String(k + 1), r.name, r.dob, r.id, r.rel, r.curr, r.tl, r.inc]; }), 10),
      P('II. Hồ sơ, tài liệu đính kèm (nếu có)', { bold: true })
    ]);
    c[c.length - 2].table.body.slice(2).forEach(function (r) { r[0].alignment = 'center'; });
    c = c.concat(docs(d.docs));
    c.push(P('Tôi cam đoan những nội dung kê khai trên là đúng sự thật và chịu trách nhiệm trước pháp luật về những nội dung đã khai./.'));
    c.push(sign('NGƯỜI LÀM ĐƠN', '(Ký, ghi rõ họ tên/ xác nhận điện tử)', d.name, d.date));
    return docDef(c);
  }

  function save(def, file) {
    return load().then(function (pm) {
      return new Promise(function (res) { pm.createPdf(def).download(file, function () { res(); }); setTimeout(res, 4000); });
    });
  }
  X.pdfUq = function (d, file) { return save(uq(d), file); };
  X.pdfBk = function (d, file) { return save(bk(d), file); };
  X.pdfDefs = { uq: uq, bk: bk, load: load };
})();
