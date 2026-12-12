(function () {
  var form = document.getElementById('contact-form');
  var feedback = document.getElementById('form-feedback');
  if (!form || !feedback) return;
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    feedback.hidden = false;
  });
})();
