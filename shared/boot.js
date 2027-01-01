/* start: back to the game you were in after a reload, otherwise the menu */
$('cupH').onclick=openBoard;
const hot=window.claude&&window.claude.hot;
if(hot&&hot.snapshot)hot.snapshot(()=>({at:G?G.id:'',S:G?saved:null}));
if(hot&&hot.ready)hot.ready(start);else start(hot&&hot.data||{});
