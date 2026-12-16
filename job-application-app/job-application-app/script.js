$(function () {
  var $f = $('#appForm'), skills = [];

  /* ---------- dynamic rows ---------- */
  function eduRow() {
    return '<div class="item"><div class="grid4">' +
      '<input type="text" name="edu_degree[]" placeholder="Degree (e.g. B.E. CSE)">' +
      '<input type="text" name="edu_inst[]" placeholder="College / University">' +
      '<input type="text" name="edu_year[]" placeholder="Year" maxlength="4">' +
      '<input type="text" name="edu_score[]" placeholder="CGPA / %"></div>' +
      '<button type="button" class="link remove">Remove</button></div>';
  }
  function expRow() {
    return '<div class="item"><div class="grid3">' +
      '<input type="text" name="exp_company[]" placeholder="Company">' +
      '<input type="text" name="exp_role[]" placeholder="Job title">' +
      '<input type="text" name="exp_from[]" placeholder="From (MM/YYYY)">' +
      '<input type="text" name="exp_to[]" placeholder="To (MM/YYYY)"></div>' +
      '<textarea name="exp_desc[]" rows="2" placeholder="What did you do there?"></textarea>' +
      '<button type="button" class="link remove">Remove</button></div>';
  }
  $('#eduRows').append(eduRow());
  $('#expRows').append(expRow());
  $('#addEdu').on('click', function () { $('#eduRows').append(eduRow()); });
  $('#addExp').on('click', function () { $('#expRows').append(expRow()); });
  $f.on('click', '.remove', function () {
    var $box = $(this).closest('.item').parent();
    if ($box.children().length > 1) $(this).closest('.item').remove();
  });
  $('#fresher').on('change', function () { $('#expWrap').toggleClass('off', this.checked); });

  /* ---------- skills chips ---------- */
  function drawChips() {
    $('#chips .chip').remove();
    $.each(skills, function (i, s) {
      $('<span class="chip">').text(s).append($('<button type="button" aria-label="Remove">').text('\u00d7').data('i', i)).insertBefore('#skillInput');
    });
    $('#skills').val(skills.join(','));
  }
  function addSkill() {
    var v = $.trim($('#skillInput').val().replace(/,/g, ''));
    if (v && $.inArray(v, skills) < 0 && skills.length < 15) { skills.push(v); drawChips(); }
    $('#skillInput').val('');
  }
  $('#skillInput').on('keydown', function (e) {
    if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); addSkill(); }
  }).on('blur', addSkill);
  $('#chips').on('click', '.chip button', function () { skills.splice($(this).data('i'), 1); drawChips(); });

  /* ---------- progress pills ---------- */
  function updateProgress() {
    var y = $(window).scrollTop() + 160, cur = 0;
    $('.sec').each(function (i) { if ($(this).offset().top <= y) cur = i; });
    $('#progress li').removeClass('on').eq(cur).addClass('on');
  }
  $(window).on('scroll', updateProgress);

  /* ---------- validation ---------- */
  function setErr(name, msg) {
    $('.err[data-for="' + name + '"]').text(msg);
    $f.find('[name="' + name + '"]').toggleClass('invalid', !!msg);
  }
  function validate() {
    var ok = true;
    $('.err').text(''); $f.find('.invalid').removeClass('invalid');
    function v(n) { return $.trim($f.find('[name="' + n + '"]').val() || ''); }
    function need(c, n, m) { if (!c) { setErr(n, m); ok = false; } }

    need(/^[A-Za-z .'-]{3,}$/.test(v('fullName')), 'fullName', 'Enter your full name (letters only).');
    need(/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v('email')), 'email', 'Enter a valid email address.');
    need(/^[6-9]\d{9}$/.test(v('phone')), 'phone', 'Enter a 10-digit mobile number.');
    need(v('dob') && new Date(v('dob')) < new Date(), 'dob', 'Choose a valid date of birth.');
    need($f.find('[name="gender"]:checked').length, 'gender', 'Select a gender.');
    need(v('city').length >= 2, 'city', 'Enter your current city.');
    need(v('address').length >= 10, 'address', 'Enter your full address.');
    need(v('position'), 'position', 'Choose a position.');
    need(v('jobType'), 'jobType', 'Choose an employment type.');
    need(v('availability'), 'availability', 'Choose a joining date.');

    var $e = $('#eduRows .item').first();
    var yr = $.trim($e.find('[name="edu_year[]"]').val());
    need($.trim($e.find('[name="edu_degree[]"]').val()) && $.trim($e.find('[name="edu_inst[]"]').val()) &&
         /^(19|20)\d{2}$/.test(yr), 'edu', 'Fill degree, college and a valid year for at least one qualification.');

    if (!$('#fresher').is(':checked')) {
      var $x = $('#expRows .item').first();
      need($.trim($x.find('[name="exp_company[]"]').val()) && $.trim($x.find('[name="exp_role[]"]').val()),
           'exp', 'Add at least one job, or tick the fresher box.');
    }
    addSkill();
    need(skills.length > 0, 'skills', 'Add at least one skill.');
    var url = v('linkedin');
    need(!url || /^https?:\/\/.+\..+/.test(url), 'linkedin', 'Enter a valid URL starting with http(s)://');
    var file = $('#resume')[0].files[0];
    need(file, 'resume', 'Upload your resume.');
    if (file) {
      need(/\.(pdf|docx?|DOCX?|PDF)$/.test(file.name), 'resume', 'Only PDF, DOC or DOCX files are allowed.');
      need(file.size <= 2 * 1024 * 1024, 'resume', 'File must be 2 MB or smaller.');
    }
    need($f.find('[name="declaration"]').is(':checked'), 'declaration', 'Please accept the declaration.');
    return ok;
  }

  /* ---------- result rendering ---------- */
  function esc(s) { return $('<div>').text(s == null ? '' : s).html(); }
  function dl(rows) {
    return $.map(rows, function (r) { return '<dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1] || '-') + '</dd>'; }).join('');
  }
  function show(d) {
    $('#rName').text(d.fullName); $('#rPos').text(d.position + ' \u2013 ' + d.jobType);
    $('#rRef').text(d.reference); $('#rTime').text(d.submittedAt);
    $('#rPersonal').html(dl([['Email', d.email], ['Mobile', d.phone], ['Date of birth', d.dob],
      ['Gender', d.gender], ['City', d.city], ['Address', d.address]]));
    $('#rPosition').html(dl([['Expected salary', d.salary ? d.salary + ' LPA' : 'Negotiable'],
      ['Available from', d.availability], ['Willing to relocate', d.relocate]]));
    var t = '<table><tr><th>Degree</th><th>Institution</th><th>Year</th><th>Score</th></tr>';
    $.each(d.education, function (i, e) {
      t += '<tr><td>' + esc(e.degree) + '</td><td>' + esc(e.institution) + '</td><td>' + esc(e.year) + '</td><td>' + esc(e.score || '-') + '</td></tr>';
    });
    $('#rEdu').html(t + '</table>');
    var x = d.fresher ? '<p>Fresher &ndash; no prior work experience.</p>' : '';
    $.each(d.experience, function (i, j) {
      x += '<div class="job"><b>' + esc(j.role) + '</b>, ' + esc(j.company) + ' <span>(' + esc(j.from || '?') + ' \u2013 ' + esc(j.to || 'Present') + ')</span><br>' + esc(j.description) + '</div>';
    });
    $('#rExp').html(x || '<p>-</p>');
    var tags = $.map(d.skills, function (s) { return '<span class="tag">' + esc(s) + '</span>'; }).join('');
    $('#rDocs').html('<dt>Skills</dt><dd>' + tags + '</dd>' + dl([['Profile link', d.linkedin],
      ['Resume', d.resume.name + ' (' + d.resume.sizeKb + ' KB)'], ['Why hire you', d.why]]));
    $('#formView').hide(); $('#resultView').prop('hidden', false).show(); window.scrollTo(0, 0);
  }

  /* ---------- submit ---------- */
  $f.on('submit', function (e) {
    e.preventDefault(); $('#formError').text('');
    if (!validate()) { $('#formError').text('Please fix the highlighted fields.'); $('.err:not(:empty)').first().get(0).scrollIntoView({ block: 'center' }); return; }
    var $b = $('#submitBtn').prop('disabled', true).text('Submitting...');
    $.ajax({ url: 'submit.php', method: 'POST', data: new FormData(this), processData: false, contentType: false, dataType: 'json' })
      .done(function (r) { show(r.data); $f[0].reset(); skills = []; drawChips(); $('#expWrap').removeClass('off'); })
      .fail(function (xhr) {
        var r = xhr.responseJSON;
        if (r && r.errors) { $.each(r.errors, function (k, m) { setErr(k, m); }); }
        $('#formError').text((r && r.message) || 'Could not reach the server. Try again.');
      })
      .always(function () { $b.prop('disabled', false).text('Submit application'); });
  });

  $('#printBtn').on('click', function () { window.print(); });
  $('#againBtn').on('click', function () { $('#resultView').hide(); $('#formView').show(); window.scrollTo(0, 0); });
});
