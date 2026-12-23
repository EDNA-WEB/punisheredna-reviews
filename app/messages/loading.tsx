export default function Loading() {
  return (
    <div className="kf kf-mail">
      <div className="kf-w">
        <div className="kf-ph kf-mail-ph"><h1>Pošta</h1></div>
        <div className="kf-mail-app">
          <aside className="kf-mail-side"><p className="kf-mail-empty">Načítám konverzace…</p></aside>
          <section className="kf-mail-chat"><div className="kf-mail-none"><b>Načítám…</b></div></section>
        </div>
      </div>
    </div>
  );
}
