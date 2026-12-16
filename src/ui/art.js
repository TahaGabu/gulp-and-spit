const paths = {
  play: 'M5 3Q5 0 8 2L22 11Q24 12 22 14L8 22Q5 24 5 21Z',
  pause: 'M4 3h6v18H4zm10 0h6v18h-6z',
  map: 'M1 5l7-3v17l-7 3zm9-3 5 3v17l-5-3zm7 3 6-3v17l-6 3z',
  shop: 'M1 9 4 2h16l3 7q-2 5-6 1-5 5-10 0-4 4-6-1zm2 4h18v9h-7v-6h-4v6H3z',
  daily: 'M3 4h3V1h3v3h6V1h3v3h3v18H3zm2 5v11h14V9zm7 1 2 3 3 1-3 2v3l-2-2-3 2 1-3-3-2 3-1z',
  sound: 'M2 8h5l6-6v20l-6-6H2zm14-2q7 6 0 12l-2-2q5-4 0-8zm3-4q10 10 0 20l-2-2q8-8 0-16z',
  mute: 'M2 8h5l6-6v20l-6-6H2zm14 0 3 3 3-3 2 2-3 3 3 3-2 2-3-3-3 3-2-2 3-3-3-3z',
  options: 'M1 5h4V2h4v3h14v3H9v3H5V8H1zm0 11h14v-3h4v3h4v3h-4v3h-4v-3H1z'
};
export const icon = k => '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="' + paths[k] + '"/></svg>';
function word(s, x, y, size, angle, color) {
  return '<g transform="translate(' + x + ' ' + y + ') rotate(' + angle + ')">' + [12, 6, 0].map((v, i) => '<text text-anchor="middle" y="' + v + '" font-size="' + size + '" stroke="' + (i === 2 ? color : '#30215e') + '" stroke-width="' + (i === 2 ? 5 : 23) + '" fill="' + (i === 2 ? color : '#7442c5') + '">' + s + '</text>').join('') + '</g>';
}
export const logo = '<svg class="logo" viewBox="0 0 570 290" aria-label="Gulp and Spit" role="img">' + word('GULP', 250, 121, 142, -6, '#fffced') + word('SPIT', 325, 245, 151, 3, '#ffdd22') + word('&amp;', 99, 224, 94, -15, '#ff597f') + '<g fill="#fff650" stroke="#30215e" stroke-linejoin="round" stroke-width="7"><path d="M472 33l9 27 24 9-24 9-9 28-10-28-23-9 23-9Z"/><path d="M49 80l7 18 18 7-18 6-7 20-6-20-18-6 18-7Z"/></g></svg>';
export const coin = '<i class="coin">◆</i>';
export const button = (action, label, cls = '') => '<button data-go="' + action + '" class="' + cls + '" aria-label="' + action + '">' + label + '</button>';
