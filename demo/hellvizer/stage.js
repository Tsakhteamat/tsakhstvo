// How the window and the whole screen share their width. An open page takes a column of `paper` px from the side
// and the track with its buttons moves over into what is left: music from the left, settings from the right.
const STAGE = { window: { paper: 320, row: 700 }, full: { paper: 400, row: 1000 } };
const STAGE_LEAST = 320; // the narrowest place for the track and its buttons

// w: width of the widget, open: number of open pages.
// both: there is room for the two pages at once.
// bar: everything under the visual in one row; in a stack when that is too narrow; tight = without the volume
function stageAt(w, format, open) {
  const { paper, row } = STAGE[format], rest = w - paper * open;
  return { paper, both: w - 2 * paper >= STAGE_LEAST, bar: rest >= row ? 'row' : rest >= 420 ? 'stack' : 'stack tight' };
}

if (typeof module !== 'undefined') module.exports = { stageAt };
