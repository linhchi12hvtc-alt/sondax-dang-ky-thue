/* Form đăng ký người phụ thuộc – giấy ủy quyền 41/UQ-ĐKT, bảng kê 07, dữ liệu cho tờ khai 20-ĐKT-TH */
(function () {
  var X = SDX, C = X.C, esc = X.esc, fld = X.fld;
  var app = document.getElementById('app'), stepsEl = document.getElementById('steps');
  var S = { i: 0, err: '', path: 'full', me: {}, ck: {}, deps: [newDep(1)], seq: 1, busy: false, code: '' };
  function newDep(id) { return { id: id, chg: false, nn: false, rel: 'con', age: 'u18', v: {}, files: [] }; }
  var RELS = [['con', 'Con'], ['vc', 'Vợ / chồng'], ['cm', 'Cha / mẹ đẻ'], ['cmvc', 'Cha / mẹ vợ, chồng'], ['dk', 'Cha dượng / mẹ kế'], ['khac', 'Người thân khác (anh chị em, ông bà, cô dì chú bác, cháu ruột)']];
  var RELN = { con: 'Con', vc: 'Vợ/chồng', cm: 'Cha/mẹ đẻ', cmvc: 'Cha/mẹ vợ/chồng', dk: 'Cha dượng/mẹ kế', cmn: 'Cha/mẹ nuôi', khac: 'Người thân khác' };
  var CH = { dob: 'Ngày sinh', id: 'Số định danh cá nhân', pp: 'Số hộ chiếu', ppDate: 'Ngày cấp hộ chiếu', ppPlace: 'Nơi cấp hộ chiếu', addr: 'Địa chỉ thường trú', curr: 'Nơi ở hiện tại', inc: 'Thu nhập bình quân tháng', to: 'Thời điểm kết thúc tính giảm trừ' };
  var full = function () { return S.path === 'full'; };
  var keys = function () { return full() ? ['me', 'npt', 'docs', 'review', 'done'] : ['me', 'tnpt', 'tdocs', 'review', 'done']; };
  var LBL = { me: 'Người lao động', npt: 'Người phụ thuộc', docs: 'Hồ sơ chứng minh', tnpt: 'Người phụ thuộc', tdocs: 'Hồ sơ chứng minh', review: 'Xem lại' };
  var M = function (k) { return S.me[k] == null ? '' : S.me[k]; };
  var dv = function (d, k) { return d.v[k] == null ? '' : d.v[k]; };
  var anyKhac = function () { return S.deps.some(function (d) { return d.rel === 'khac'; }); };

  /* ---------- Bước 1 ---------- */
  function viewMe() {
    var P = [['full', 'Đăng ký mới, thay đổi hoặc ngừng giảm trừ', 'Người phụ thuộc chưa từng đăng ký, hoặc cần cập nhật thông tin, dừng tính giảm trừ'], ['transfer', 'Đã đăng ký tại đơn vị cũ', 'Người phụ thuộc đã có mã số thuế, thông tin không thay đổi; tôi mới chuyển sang Sondax Travel']];
    return '<h1>Thông tin người lao động</h1><div class="opts">' + P.map(function (o) { return '<button type="button" class="opt' + (S.path === o[0] ? ' on' : '') + '" data-act="path" data-v="' + o[0] + '" aria-pressed="' + (S.path === o[0]) + '"><b>' + o[1] + '</b><span>' + o[2] + '</span></button>'; }).join('') + '</div>' +
      X.box('Thông tin của bạn',
        fld('Họ và tên (chữ in hoa)', 'me.name', M('name'), { req: 1, ph: 'NGUYỄN VĂN A', fmt: 'upper' }) +
        fld('Mã số thuế / số định danh cá nhân', 'me.mst', M('mst'), { req: 1, im: 'numeric', ph: '10 hoặc 12 số', pattern: '[0-9]{10}|[0-9]{12}|[0-9]{10}-[0-9]{3}', title: '10 hoặc 12 chữ số', help: 'Thường là số CCCD 12 số. Tra cứu trên VNeID: Ví giấy tờ → Thông tin thuế.' }) +
        fld('Điện thoại liên hệ', 'me.phone', M('phone'), { req: 1, type: 'tel', ph: '09xx xxx xxx' }) +
        fld('Email', 'me.email', M('email'), { req: 1, type: 'email', ph: 'ten@sondaxtravel.com' }) +
        fld('Mã nhân viên', 'me.emp', M('emp'), { ph: 'NV0123' }) + fld('Phòng ban', 'me.dept', M('dept'), { ph: 'Điều hành tour' })) +
      '<div style="margin-top:20px">' + X.check('one', S.ck.one, 'Tôi chỉ đăng ký người phụ thuộc tại ' + C.COMPANY_LEGAL + ' (nếu bạn có thu nhập ở nơi khác, không đăng ký trùng ở nơi đó)', true) + '</div>' +
      '<p class="lead" style="font-size:14px">Chưa có mã số thuế cá nhân? Vui lòng liên hệ Phòng Nhân sự (<a href="mailto:hr@sondaxtravel.com">hr@sondaxtravel.com</a> · Minh Chi <a href="tel:0352026313">0352 026 313</a>) để được hỗ trợ.</p>';
  }

  function relSel(d, j) { return fld('Quan hệ với bạn', 'd.' + j + '.rel', d.rel, { rr: 1, opts: RELS }); }
  function khacBox(d, j) {
    return '<div class="warn" style="margin-top:16px"><p style="margin:0">Người thân khác chỉ được tính là người phụ thuộc khi không nơi nương tựa, đang sống cùng bạn và bạn có nghĩa vụ nuôi dưỡng. Bảng kê 07/XN-NPT-TNCN được lập tự động từ thông tin dưới đây để bạn tải về ký ở bước Xem lại.</p>' +
      '<div class="grid" style="margin-top:12px">' + fld('Nơi ở hiện tại của người phụ thuộc', 'd.' + j + '.currK', dv(d, 'currK'), { req: 1, ph: 'Số nhà, đường, xã/phường, tỉnh/thành phố' }) + '</div></div>';
  }
  function meBk() {
    return anyKhac() ? '<div class="box" style="margin-top:0"><h2>Thông tin của bạn cho bảng kê 07/XN-NPT-TNCN</h2><div class="grid">' +
      fld('Nơi cấp mã số thuế / giấy tờ tùy thân', 'me.noiCap', M('noiCap'), { ph: 'Ví dụ: Bộ Công an' }) +
      fld('Nơi ở hiện tại của bạn', 'me.noiO', M('noiO'), { req: 1, ph: 'Số nhà, đường, xã/phường, tỉnh/thành phố' }) + '</div></div>' : '';
  }

  /* ---------- Bước 2 (đăng ký mới / thay đổi) ---------- */
  var GRP = [['con', 'Con'], ['vc', 'Vợ / chồng'], ['cm', 'Cha / mẹ'], ['khac', 'Người thân khác']];
  var CM = [['cm', 'Cha / mẹ đẻ'], ['cmvc', 'Cha / mẹ vợ hoặc chồng'], ['dk', 'Cha dượng / mẹ kế'], ['cmn', 'Cha / mẹ nuôi hợp pháp']];
  var grpOf = function (r) { return /^(cm|cmvc|dk|cmn)$/.test(r) ? 'cm' : r; };
  function pills(items, on, act, j) {
    return '<div class="pills">' + items.map(function (o) { return '<button type="button" class="pill' + (on === o[0] ? ' on' : '') + '" data-act="' + act + '" data-j="' + j + '" data-v="' + o[0] + '" aria-pressed="' + (on === o[0]) + '">' + o[1] + '</button>'; }).join('') + '</div>';
  }
  function special(d, j, p) {
    return '<div class="q">Người này có thuộc trường hợp đặc biệt nào không? <span style="font-weight:400;color:#64748B">(không bắt buộc)</span></div>' +
      '<div style="margin-top:8px;display:flex;flex-direction:column;gap:6px">' +
      X.check('d.' + j + '.kt', d.v.kt, 'Là người khuyết tật<small>Có giấy xác nhận khuyết tật do UBND xã, phường cấp.</small>') +
      X.check('d.' + j + '.nlhv', d.v.nlhv, 'Mất năng lực hành vi dân sự') + '</div>' +
      '<div class="grid" style="margin-top:12px">' + fld('Tỷ lệ suy giảm khả năng lao động (%)', p + 'tl', dv(d, 'tl'), { im: 'numeric', ph: 'Nếu có', pattern: '[0-9]{1,3}', title: 'Số từ 0 đến 100', help: 'Ghi theo biên bản giám định y khoa. Bỏ trống nếu không có.' }) + '</div>';
  }
  function viewNpt() {
    var h = '<h1>Người phụ thuộc</h1><p class="lead">Khai lần lượt từng người. Form chỉ hỏi những thông tin cần cho đúng trường hợp của bạn.</p><div style="margin-top:24px;display:flex;flex-direction:column;gap:20px">';
    S.deps.forEach(function (d, j) {
      var isNew = !d.chg, g = grpOf(d.rel), p = 'd.' + j + '.';
      h += '<fieldset class="dep"><legend>Người phụ thuộc ' + (j + 1) + '</legend>' +
        '<div class="q">Mối quan hệ của người phụ thuộc với bạn <span class="r">*</span></div>' + pills(GRP, g, 'grp', j);
      if (g === 'cm') h += '<div class="grid" style="margin-top:14px">' + fld('Cụ thể', p + 'rel', d.rel, { opts: CM }) + '</div>';
      if (d.rel === 'khac') h += khacBox(d, j);
      h += '<div class="q">Người này đã từng được đăng ký người phụ thuộc chưa?</div>' +
        pills([['0', 'Chưa, đăng ký lần đầu'], ['1', 'Rồi, cần cập nhật hoặc ngừng']], d.chg ? '1' : '0', 'chg', j);
      h += '<div class="sub"><div class="t">Thông tin cơ bản</div><div class="grid">' +
        fld('Họ và tên', p + 'name', dv(d, 'name'), { req: 1, ph: 'NGUYỄN THỊ B', fmt: 'upper', help: 'Ghi đúng như trên giấy khai sinh hoặc CCCD.' }) +
        fld('Ngày sinh', p + 'dob', dv(d, 'dob'), { req: isNew, type: 'date' }) +
        (d.nn ? '' : fld('Số định danh cá nhân', p + 'id', dv(d, 'id'), { req: isNew, im: 'numeric', ph: '12 số', pattern: '[0-9]{12}', title: '12 chữ số', max: 12, help: 'In trên CCCD, hoặc mục "Số định danh cá nhân" trên giấy khai sinh của con.' })) +
        (d.chg ? fld('Mã số thuế của người này', p + 'mstNpt', dv(d, 'mstNpt'), { req: 1, im: 'numeric', help: 'Thường trùng với số định danh cá nhân.' }) : '') +
        fld('Quốc tịch', p + 'nat', d.nn ? 'nn' : 'vn', { rr: 1, opts: [['vn', 'Việt Nam'], ['nn', 'Nước ngoài']] }) + '</div>' +
        (d.chg ? '<p style="margin:12px 0 0;font-size:14px;color:#92400E;line-height:1.6">Chỉ điền mục có thay đổi; mục không đổi để trống.</p>' : '') + '</div>';
      if (d.nn) h += '<div class="sub"><div class="t">Hộ chiếu và địa chỉ</div><div class="grid">' +
        fld('Số hộ chiếu', p + 'pp', dv(d, 'pp'), { req: isNew }) + fld('Ngày cấp hộ chiếu', p + 'ppDate', dv(d, 'ppDate'), { req: isNew, type: 'date' }) +
        fld('Nơi cấp hộ chiếu', p + 'ppPlace', dv(d, 'ppPlace'), { req: isNew }) + fld('Địa chỉ thường trú', p + 'addr', dv(d, 'addr'), { req: isNew }) +
        fld('Nơi ở hiện tại', p + 'curr', dv(d, 'curr'), { req: isNew }) + '</div></div>';
      if (g === 'con') {
        h += '<div class="sub"><div class="t">Con bao nhiêu tuổi?</div>' + pills([['u18', 'Dưới 18 tuổi'], ['o18', 'Từ 18 tuổi trở lên']], d.age, 'age', j);
        if (d.age === 'u18') h += '<p class="note ok">Con dưới 18 tuổi không cần khai thu nhập hay điều kiện gì thêm.</p>';
        else {
          h += '<div class="grid">' +
            fld('Con có đang đi học không?', p + 'hoc', dv(d, 'hoc') || 'co', { req: 1, rr: 1, opts: [['co', 'Có, đang học đại học / cao đẳng / trung cấp / học nghề'], ['khong', 'Không đi học']], help: 'Con từ 18 tuổi chỉ được tính khi đang đi học (hoặc khuyết tật, không có khả năng lao động).' }) +
            fld('Thu nhập trung bình mỗi tháng của con (đồng)', p + 'inc', dv(d, 'inc'), { req: isNew, im: 'numeric', ph: 'Ví dụ: 2.000.000', help: 'Gồm cả tiền làm thêm. Ghi 0 nếu không có.' }) + '</div>';
          if (d.v.hoc === 'khong') h += special(d, j, p);
        }
        h += '</div>';
      } else {
        h += '<div class="sub"><div class="t">Thu nhập của người này</div><div class="grid">' +
          fld('Thu nhập trung bình mỗi tháng (đồng)', p + 'inc', dv(d, 'inc'), { req: isNew, im: 'numeric', ph: 'Ghi 0 nếu không có', help: 'Tính tất cả: lương, lương hưu, tiền cho thuê nhà… Trên 3 triệu đồng/tháng thì không được tính là người phụ thuộc.' }) + '</div>' +
          special(d, j, p) + '</div>';
      }
      if (d.chg) h += '<div class="sub"><div class="t">Ngừng tính giảm trừ?</div><div class="grid">' + fld('Tháng/năm thôi tính giảm trừ', p + 'to', dv(d, 'to'), { im: 'numeric', ph: 'MM/YYYY', max: 7, fmt: 'mmyy', pattern: '(0[1-9]|1[0-2])/[0-9]{4}', title: 'Ví dụ: 12/2026', help: 'Ví dụ 12/2026 nếu con bắt đầu đi làm từ tháng 01/2027. Bỏ trống nếu chỉ cập nhật thông tin.' }) + '</div></div>';
      if (S.deps.length > 1) h += '<button type="button" class="rm" data-act="rm" data-j="' + j + '">Xóa người này</button>';
      h += '</fieldset>';
    });
    return h + '<button type="button" class="add" data-act="add">+ Thêm người phụ thuộc</button>' + meBk() + '</div>';
  }

  /* ---------- Bước 2 (chuyển đơn vị) ---------- */
  function viewTnpt() {
    var h = '<h1>Người phụ thuộc đã đăng ký</h1><p class="info" style="margin-top:16px">Người phụ thuộc đã được đăng ký và có mã số thuế không cần đăng ký lại khi bạn chuyển nơi làm việc. Bạn chỉ cần cung cấp hồ sơ chứng minh cho Sondax Travel. Nếu thông tin người phụ thuộc có thay đổi, hãy quay lại và chọn trường hợp đăng ký, thay đổi.</p><div style="margin-top:24px;display:flex;flex-direction:column;gap:20px">';
    S.deps.forEach(function (d, j) {
      var p = 'd.' + j + '.';
      h += '<fieldset class="dep"><legend>Người phụ thuộc ' + (j + 1) + '</legend><div class="grid" style="margin-top:12px">' +
        fld('Họ và tên', p + 'name', dv(d, 'name'), { req: 1, fmt: 'upper' }) +
        fld('Mã số thuế / số định danh của người phụ thuộc', p + 'mstNpt', dv(d, 'mstNpt'), { req: 1, im: 'numeric' }) + relSel(d, j) +
        '</div>' +
        (d.rel === 'khac' ? khacBox(d, j) : '') +
        (S.deps.length > 1 ? '<button type="button" class="rm" data-act="rm" data-j="' + j + '">Xóa người này</button>' : '') + '</fieldset>';
    });
    return h + '<button type="button" class="add" data-act="add">+ Thêm người phụ thuộc</button>' + meBk() + '</div>';
  }

  /* ---------- Bước 3 ---------- */
  function viewDocs(transfer) {
    var h = '<h1>Hồ sơ chứng minh</h1><p class="lead">' + (transfer ? 'Hồ sơ chứng minh quan hệ và điều kiện của từng người phụ thuộc, theo Điều 4 Thông tư 87/2026/TT-BTC.' : 'Tải lên bản chụp giấy tờ chứng minh của từng người phụ thuộc. Tên giấy tờ được liệt kê vào mục "Hồ sơ, tài liệu đính kèm" của giấy ủy quyền ở bước Xem lại.') + '</p><div style="margin-top:20px;display:flex;flex-direction:column;gap:12px">';
    S.deps.forEach(function (d, j) { h += X.fileField('Người phụ thuộc ' + (j + 1) + (d.v.name ? ' (' + esc(d.v.name) + ')' : '') + ': giấy khai sinh hoặc CCCD, giấy tờ chứng minh quan hệ', 'dep' + j, d.files, true); });
    h += '</div><div style="margin-top:20px;display:flex;flex-direction:column;gap:4px">' +
      (transfer ? X.check('t1', S.ck.t1, 'Đơn vị cũ đã ngừng tính giảm trừ cho các người phụ thuộc trên từ tháng tôi nghỉ việc', true) : X.check('u1', S.ck.u1, 'Tôi ủy quyền cho ' + C.COMPANY_LEGAL + ' đăng ký thuế cho người phụ thuộc nêu trên', true)) +
      X.check('u2', S.ck.u2, 'Tôi cam kết người phụ thuộc có thu nhập bình quân tháng không quá 3 triệu đồng và chưa được người nộp thuế khác đăng ký giảm trừ trong năm', true) +
      X.check('u3', S.ck.u3, 'Tôi đồng ý để ' + C.COMPANY_LEGAL + ' thu thập và sử dụng thông tin cá nhân, giấy tờ đã cung cấp chỉ cho mục đích đăng ký thuế với cơ quan thuế', true) + '</div>' +
      '<label class="hp" aria-hidden="true">Website<input tabindex="-1" autocomplete="off" data-f="website" value=""></label>';
    return h;
  }

  /* ---------- Dữ liệu cho văn bản ---------- */
  function docsList(list) { var out = []; list.forEach(function (d) { if (d.files.length) out.push('Hồ sơ của ' + (d.v.name || 'người phụ thuộc') + ': ' + d.files.map(function (f) { return f.name; }).join(', ')); }); return out; }
  function uqData() {
    var rowsA = [], rowsB = [], rowsC = [];
    S.deps.forEach(function (d) {
      var v = d.v;
      if (d.chg) {
        var ks = Object.keys(CH).filter(function (f) { return v[f]; });
        if (d.natTouched) ks.unshift('nat');
        ks.forEach(function (f) { rowsC.push({ name: v.name || '', mst: v.mstNpt || '', field: f === 'nat' ? 'Quốc tịch' : CH[f], old: '', neu: f === 'nat' ? (d.nn ? 'Nước ngoài' : 'Việt Nam') : (f === 'dob' || f === 'ppDate') ? X.dmy(v[f]) : v[f] }); });
        if (!ks.length) rowsC.push({ name: v.name || '', mst: v.mstNpt || '', field: '', old: '', neu: '' });
      } else if (d.nn) rowsB.push({ name: v.name || '', dob: X.dmy(v.dob), nat: 'Nước ngoài', pp: v.pp || '', ppDate: X.dmy(v.ppDate), ppPlace: v.ppPlace || '', addr: v.addr || '', curr: v.curr || '', phone: M('phone'), email: M('email'), rel: RELN[d.rel], from: C.DEDUCT_FROM, to: '' });
      else rowsA.push({ name: v.name || '', dob: X.dmy(v.dob), id: v.id || '', phone: M('phone'), email: M('email'), rel: RELN[d.rel], from: C.DEDUCT_FROM, to: '' });
    });
    return { name: M('name'), mst: M('mst'), rowsA: rowsA, rowsB: rowsB, rowsC: rowsC, docs: docsList(S.deps), date: X.today() };
  }
  function bkData() {
    var K = S.deps.filter(function (d) { return d.rel === 'khac'; });
    return { name: M('name'), mst: M('mst'), noiCap: M('noiCap'), noiO: M('noiO'), date: X.today(), docs: docsList(K),
      rows: K.map(function (d) { var v = d.v; return { name: v.name || '', dob: X.dmy(v.dob), id: v.id || v.mstNpt || v.pp || '', rel: 'Người thân khác', curr: v.currK || '', tl: v.tl || '', inc: v.inc || '' }; }) };
  }
  function depOut(d) {
    var v = d.v, t = full() ? (d.chg ? 'Thay đổi / ngừng giảm trừ' : 'Đăng ký lần đầu') : 'Đã đăng ký tại đơn vị cũ';
    return { kind: full() ? (d.chg ? 'change' : 'new') : 'transfer', kindTitle: t, name: v.name || '', dob: X.dmy(v.dob), mstNpt: v.mstNpt || '',
      nat: full() ? (d.chg && !d.natTouched ? '' : d.nn ? 'Nước ngoài' : 'Việt Nam') : '', id: d.nn ? '' : (v.id || ''),
      pp: d.nn ? (v.pp || '') : '', ppDate: d.nn ? X.dmy(v.ppDate) : '', ppPlace: d.nn ? (v.ppPlace || '') : '', addr: d.nn ? (v.addr || '') : '', curr: d.nn ? (v.curr || '') : (v.currK || ''),
      rel: RELN[d.rel] || '', nlhv: v.nlhv ? 'x' : '', kt: v.kt ? 'x' : '', tl: v.tl || '', inc: v.inc || '',
      from: !full() || !d.chg ? C.DEDUCT_FROM : '', to: full() && d.chg ? (v.to || '') : '', files: d.files.map(function (f) { return f.name; }).join(', ') };
  }

  /* ---------- Xem lại / hoàn tất ---------- */
  function papers() {
    if (!full()) return '';
    var h = '<h2 style="margin:28px 0 0;font-size:18px">Giấy ủy quyền của bạn</h2><p class="lead" style="font-size:14px;margin-top:4px">Được lập tự động từ thông tin vừa kê khai. Kiểm tra kỹ họ tên, ngày sinh, số định danh và thời điểm giảm trừ; nếu cần sửa, quay lại bước tương ứng.</p>' +
      '<div style="margin-top:12px;display:flex;flex-wrap:wrap;gap:12px"><button type="button" class="btn out" data-act="pdf" data-v="uq">Tải giấy ủy quyền (PDF)</button><button type="button" class="btn ghost" data-act="word" data-v="uq">Tải bản Word</button></div>' +
      '<div class="paper">' + X.sheet(X.uqBody(uqData())) + '</div>';
    if (anyKhac()) h += '<h2 style="margin:28px 0 0;font-size:18px">Bảng kê 07/XN-NPT-TNCN</h2><p class="lead" style="font-size:14px;margin-top:4px">Dành cho người phụ thuộc là người thân không nơi nương tựa. In, ký và nộp bản gốc cùng giấy ủy quyền.</p>' +
      '<div style="margin-top:12px;display:flex;flex-wrap:wrap;gap:12px"><button type="button" class="btn out" data-act="pdf" data-v="bk">Tải bảng kê 07 (PDF)</button><button type="button" class="btn ghost" data-act="word" data-v="bk">Tải bản Word</button></div>' +
      '<div class="paper">' + X.sheet(X.bkBody(bkData())) + '</div>';
    return h;
  }
  function viewReview() {
    return '<h1>Xem lại</h1><div class="sum"><table>' +
      '<tr><td>Người nộp thuế</td><td><strong>' + esc(M('name')) + '</strong> · MST ' + esc(M('mst')) + '</td></tr>' +
      '<tr><td>Trường hợp</td><td><strong>' + (full() ? 'Đăng ký mới / thay đổi / ngừng giảm trừ' : 'Đã đăng ký tại đơn vị cũ (chỉ nộp hồ sơ chứng minh)') + '</strong></td></tr>' +
      S.deps.map(function (d, j) { return '<tr><td>Người phụ thuộc ' + (j + 1) + '</td><td><strong>' + esc(d.v.name) + '</strong> · ' + esc(RELN[d.rel]) + (full() ? ' · ' + (d.chg ? 'thay đổi / ngừng' : 'đăng ký lần đầu') : '') + '<br><span style="color:#475569;font-size:14px">' + d.files.length + ' tệp đính kèm</span></td></tr>'; }).join('') +
      '<tr><td>Hồ sơ</td><td>' + (full() ? 'Giấy ủy quyền 41/UQ-ĐKT' + (anyKhac() ? ', bảng kê 07/XN-NPT-TNCN' : '') + ', tờ khai 20-ĐKT-TH (Phòng Nhân sự lập), hồ sơ chứng minh' : 'Hồ sơ chứng minh người phụ thuộc') + '</td></tr></table></div>' +
      '<p class="lead">' + (full() ? 'Chọn Gửi hồ sơ để gửi thông tin. Bạn có thể tải giấy ủy quyền ngay bên dưới hoặc sau khi gửi, rồi in, ký tay và nộp bản gốc cho Phòng Nhân sự.' : 'Chọn Gửi hồ sơ để gửi hồ sơ cho Phòng Nhân sự.') + '</p>' + papers();
  }
  function viewDone() {
    var h = '<div class="done"><svg aria-hidden="true" width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="#15803D" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="m8 12 3 3 5-6"/></svg>' +
      '<h1>Hoàn tất kê khai</h1><p>Phòng Nhân sự đã nhận thông tin, mã hồ sơ <strong style="color:#14213D">' + esc(S.code) + '</strong>.</p>';
    if (full()) h += '<div style="margin-top:24px;display:flex;flex-wrap:wrap;gap:12px;justify-content:center"><button type="button" class="btn " data-act="pdf" data-v="uq">Tải giấy ủy quyền (PDF)</button><button type="button" class="btn ghost" data-act="word" data-v="uq">Tải bản Word</button>' +
      (anyKhac() ? '<button type="button" class="btn out" data-act="pdf" data-v="bk">Tải bảng kê 07 (PDF)</button><button type="button" class="btn ghost" data-act="word" data-v="bk">Tải bản Word</button>' : '') + '</div>' +
      '<div class="next"><div style="font-size:16px;font-weight:700">Bước tiếp theo</div><ol><li>In giấy ủy quyền vừa tải' + (anyKhac() ? ' và bảng kê 07/XN-NPT-TNCN' : '') + '</li><li>Ký và ghi rõ họ tên</li><li>Nộp bản gốc cho Phòng Nhân sự trước ngày <strong style="color:#92400E">' + C.DEADLINE + '</strong></li></ol></div>';
    else h += '<p>Không cần giấy ủy quyền. Phòng Nhân sự đối chiếu thông tin người phụ thuộc trên hệ thống thuế và áp dụng giảm trừ khi tính thuế thu nhập cá nhân hằng tháng.</p>';
    return h + '<a class="btn ghost" style="margin-top:24px" href="index.html">Về trang thông tin</a></div>';
  }

  /* ---------- Khung ---------- */
  function render() {
    var K = keys(), i = S.i, last = 4, k = K[i];
    stepsEl.innerHTML = X.stepsNav(K.slice(0, last).map(function (x) { return LBL[x]; }), i);
    var v = { me: viewMe, npt: viewNpt, tnpt: viewTnpt, docs: function () { return viewDocs(false); }, tdocs: function () { return viewDocs(true); }, review: viewReview, done: viewDone }[k];
    var h = (i < last ? '<p class="req-note">Trường có dấu <span class="r">*</span> là bắt buộc.</p>' : '') + v();
    if (i < last) {
      if (S.err) h += '<p class="err" role="alert">' + esc(S.err) + '</p>';
      h += '<div class="navb"><button type="button" class="btn ghost" data-act="back"' + (i === 0 ? ' style="visibility:hidden"' : '') + '>Quay lại</button>' +
        '<button type="button" class="btn" data-act="next"' + (S.busy ? ' disabled' : '') + '>' + (S.busy ? '<span class="spin"></span>Đang gửi…' : i === 3 ? 'Gửi hồ sơ' : 'Tiếp tục') + '</button></div>';
    }
    app.innerHTML = h;
    X.fitPapers(app);
  }
  function go(i) { S.i = i; S.err = ''; render(); window.scrollTo({ top: 0, behavior: 'smooth' }); }

  function send() {
    S.busy = true; S.err = ''; render();
    var groups = S.deps.map(function (d, j) { return { tag: 'NPT' + (j + 1) + '-' + (d.v.name || ''), files: d.files }; });
    X.readFiles(groups).then(function (files) {
      var p = { kind: 'NPT', hp: S.me.website || '', date: X.today(), path: S.path,
        me: { name: M('name'), mst: M('mst'), phone: M('phone'), email: M('email'), emp: M('emp'), dept: M('dept'), noiCap: M('noiCap'), noiO: M('noiO') },
        deps: S.deps.map(depOut), files: files };
      if (full()) {
        p.uqWord = X.wordDoc('Giấy ủy quyền 41/UQ-ĐKT', X.uqBody(uqData()), false);
        if (anyKhac()) p.bkWord = X.wordDoc('Bảng kê 07/XN-NPT-TNCN', X.bkBody(bkData()), false);
      }
      return X.submit(p);
    }).then(function (r) { S.busy = false; S.code = r.id; go(4); })
      .catch(function (e) { S.busy = false; S.err = 'Chưa gửi được hồ sơ: ' + (e && e.message ? e.message : e) + ' Vui lòng thử lại, hoặc liên hệ Phòng Nhân sự (' + C.HR_CONTACT + ').'; render(); });
  }

  app.addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]'); if (!b) return;
    var a = b.getAttribute('data-act'), j = +b.getAttribute('data-j');
    if (a === 'path') { if (S.path !== b.getAttribute('data-v')) { S.path = b.getAttribute('data-v'); S.ck.u1 = S.ck.t1 = false; } render(); }
    else if (a === 'chg') { S.deps[j].chg = b.getAttribute('data-v') === '1'; render(); }
    else if (a === 'grp') { var gv = b.getAttribute('data-v'); if (grpOf(S.deps[j].rel) !== gv) S.deps[j].rel = gv; render(); }
    else if (a === 'age') { var dd = S.deps[j]; dd.age = b.getAttribute('data-v'); if (dd.age === 'u18') ['inc', 'hoc', 'kt', 'nlhv', 'tl'].forEach(function (k) { delete dd.v[k]; }); render(); }
    else if (a === 'add') { S.seq++; S.deps.push(newDep(S.seq)); render(); }
    else if (a === 'rm') { if (S.deps.length > 1) { S.deps.splice(j, 1); render(); } }
    else if (a === 'rmfile') { S.deps[+b.getAttribute('data-key').slice(3)].files.splice(+b.getAttribute('data-k'), 1); render(); }
    else if (a === 'pdf' || a === 'word') {
      var bk = b.getAttribute('data-v') === 'bk', body = bk ? X.bkBody(bkData()) : X.uqBody(uqData());
      var file = (bk ? 'Bang ke 07-XN-NPT-TNCN - ' : 'Giay uy quyen 41-UQ-DKT - ') + (M('name') || 'nguoi lao dong');
      if (a === 'word') X.downloadWord(bk ? 'Bảng kê 07/XN-NPT-TNCN' : 'Giấy ủy quyền 41/UQ-ĐKT', body, file);
      else if (!b.disabled) {
        var label = b.innerHTML; b.disabled = true; b.innerHTML = 'Đang tạo PDF…';
        var done = function () { b.disabled = false; b.innerHTML = label; };
        (bk ? X.pdfBk(bkData(), X.slug(file) + '.pdf') : X.pdfUq(uqData(), X.slug(file) + '.pdf'))
          .then(done, function () { done(); X.printDoc(body); });
      }
    }
    else if (a === 'back') go(Math.max(0, S.i - 1));
    else if (a === 'next') {
      if (S.busy) return;
      if (!X.validate(app)) { S.err = 'Vui lòng điền đầy đủ các trường bắt buộc (*) và ghi tháng/năm theo dạng MM/YYYY (ví dụ 01/2026) trước khi tiếp tục.'; render(); X.validate(app); return; }
      if (S.i === 3) send(); else go(S.i + 1);
    }
  });
  stepsEl.addEventListener('click', function (e) { var b = e.target.closest('[data-act="go"]'); if (b && +b.getAttribute('data-j') < S.i && S.i < 4) go(+b.getAttribute('data-j')); });

  function setField(path, v) {
    var p = path.split('.');
    if (p[0] === 'me') S.me[p[1]] = v;
    else if (p[0] === 'website') S.me.website = v;
    else if (p[0] === 'd') {
      var d = S.deps[+p[1]], f = p[2];
      if (f === 'rel') d.rel = v; else if (f === 'nat') { d.nn = v === 'nn'; d.natTouched = true; } else d.v[f] = v;
    }
  }
  function onField(e, isChange) {
    var t = e.target;
    if (t.hasAttribute('data-f')) {
      var v = t.value, fmt = t.getAttribute('data-fmt');
      if (fmt === 'mmyy') { v = X.mmyy(v); if (t.value !== v) t.value = v; }
      if (fmt === 'upper' && isChange) { v = v.toUpperCase(); t.value = v; }
      setField(t.getAttribute('data-f'), v);
      if (isChange && t.hasAttribute('data-rr')) render();
    } else if (t.hasAttribute('data-c') && isChange) {
      var c = t.getAttribute('data-c').split('.');
      if (c[0] === 'd') S.deps[+c[1]].v[c[2]] = t.checked; else S.ck[c[0]] = t.checked;
    } else if (t.hasAttribute('data-file') && isChange) {
      var d = S.deps[+t.getAttribute('data-file').slice(3)]; d.files = d.files.concat(Array.prototype.slice.call(t.files || [])); render();
    }
  }
  app.addEventListener('input', function (e) { onField(e, false); });
  app.addEventListener('change', function (e) { onField(e, true); });
  window.addEventListener('beforeunload', function (e) { if (S.i > 0 && S.i < 4) { e.preventDefault(); e.returnValue = ''; } });
  render();
})();
