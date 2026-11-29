(function () {
  'use strict';
  var elenco = document.querySelector('[data-elenco-editori]');
  if (!elenco) return;
  var filtro = elenco.querySelector('[data-filtro-editori]');
  var genere = filtro.querySelector('#genere-editori');
  var stato = filtro.querySelector('#stato-editori');
  var totale = filtro.querySelector('[data-totale-editori]');
  var reset = filtro.querySelector('[data-reset-editori]');
  var gruppi = elenco.querySelectorAll('[data-gruppo-editori]');

  function filtra() {
    var visibili = 0;
    gruppi.forEach(function (gruppo) {
      var statoCorrisponde = !stato.value || gruppo.dataset.gruppoEditori === stato.value;
      var presenti = 0;
      gruppo.querySelectorAll('[data-generi]').forEach(function (riga) {
        var genereCorrisponde = !genere.value || riga.dataset.generi.split(' ').includes(genere.value);
        riga.hidden = !statoCorrisponde || !genereCorrisponde;
        if (!riga.hidden) presenti++;
      });
      gruppo.hidden = presenti === 0;
      elenco.querySelector('[data-indice-editori="' + gruppo.id + '"]').hidden = gruppo.hidden;
      visibili += presenti;
    });
    totale.textContent = visibili === 0 ? 'Nessun editore con questi filtri' : (visibili === 1 ? '1 editore' : visibili + ' editori');
    reset.hidden = !genere.value && !stato.value;
  }

  genere.addEventListener('change', filtra);
  stato.addEventListener('change', filtra);
  reset.addEventListener('click', function () {
    genere.value = stato.value = '';
    filtra();
    genere.focus();
  });
  filtro.hidden = false;
  filtra();
})();
