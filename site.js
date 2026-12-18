/* Gemeinsame Helfer für die öffentlichen Seiten. Liest Events und News aus Supabase. */
var CW = (function () {
  var URL_ = "https://zuvosoehimmnxxgfknoh.supabase.co";
  var KEY = "sb_publishable_SFfLym0ZMC1UcXS8N2x5pQ_eCqzZTkX";
  var TZ = "Europe/Berlin";

  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function paras(text) {
    return String(text || "").trim().split(/\n\s*\n/).filter(Boolean).map(function (p) {
      return "<p>" + esc(p).replace(/\n/g, "<br>") + "</p>";
    }).join("");
  }
  function dateLong(iso) {
    return new Date(iso).toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: TZ });
  }
  function dateShort(iso) {
    return new Date(iso).toLocaleDateString("de-DE", { day: "numeric", month: "long", year: "numeric", timeZone: TZ });
  }
  function time(iso) {
    return new Date(iso).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit", timeZone: TZ }) + " Uhr";
  }
  function get(path) {
    return fetch(URL_ + "/rest/v1/" + path, { headers: { apikey: KEY, Authorization: "Bearer " + KEY } })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
  }
  function upcomingEvents() {
    var cutoff = new Date(Date.now() - 12 * 3600 * 1000).toISOString();
    return get("events?select=*&published=eq.true&starts_at=gte." + encodeURIComponent(cutoff) + "&order=starts_at.asc");
  }
  function pastEvents() {
    var cutoff = new Date(Date.now() - 12 * 3600 * 1000).toISOString();
    return get("events?select=id,title,starts_at,location&published=eq.true&starts_at=lt." + encodeURIComponent(cutoff) + "&order=starts_at.desc&limit=10");
  }
  function counts() {
    return fetch(URL_ + "/rest/v1/rpc/event_counts", { method: "POST", headers: { apikey: KEY, Authorization: "Bearer " + KEY, "Content-Type": "application/json" }, body: "{}" })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (rows) { var m = {}; rows.forEach(function (x) { m[x.event_id] = x; }); return m; })
      .catch(function () { return {}; });
  }
  /* Anmeldestatus eines Events: open, label (für die Pill), people (Satz zur Teilnehmerzahl oder leer) */
  function regState(ev, c) {
    c = c || { confirmed: 0, taken: 0 };
    var now = Date.now();
    var st = { open: false, label: "", people: "" };
    if (c.confirmed >= 3) st.people = c.confirmed + " OCs sind schon dabei";
    if (!ev.registration_open) { st.label = "Anmeldung geschlossen"; return st; }
    if (ev.registration_deadline && new Date(ev.registration_deadline).getTime() < now) { st.label = "Anmeldung beendet"; return st; }
    if (ev.capacity && c.taken >= ev.capacity) { st.label = "Ausgebucht"; return st; }
    st.open = true;
    var left = ev.capacity ? ev.capacity - c.taken : null;
    if (left !== null && left <= 10) st.label = left === 1 ? "Noch 1 Platz" : "Noch " + left + " Plätze";
    else if (ev.registration_deadline) st.label = "Anmeldung bis " + new Date(ev.registration_deadline).toLocaleDateString("de-DE", { day: "numeric", month: "long", timeZone: TZ });
    else st.label = "Anmeldung offen";
    return st;
  }
  function pill(label) {
    return '<span class="pill"><span class="pill-dot" aria-hidden="true"></span>' + esc(label) + '</span>';
  }
  function news(limit) {
    return get("news?select=id,title,body,published_at&published=eq.true&order=published_at.desc&limit=" + (limit || 5));
  }
  function icsStamp(iso) {
    return new Date(iso).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
  }
  function icsEsc(s) { return String(s || "").replace(/\\/g, "\\\\").replace(/,/g, "\\,").replace(/;/g, "\\;").replace(/\n/g, "\\n"); }
  function downloadIcs(ev) {
    var end = ev.ends_at || new Date(new Date(ev.starts_at).getTime() + 4 * 3600 * 1000).toISOString();
    var ics = [
      "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Clongowes Alumni Deutschland//DE", "CALSCALE:GREGORIAN",
      "BEGIN:VEVENT",
      "UID:" + ev.id + "@clongowes-germany.de",
      "DTSTAMP:" + icsStamp(new Date().toISOString()),
      "DTSTART:" + icsStamp(ev.starts_at),
      "DTEND:" + icsStamp(end),
      "SUMMARY:" + icsEsc("Clongowes Alumni Deutschland – " + ev.title),
      "LOCATION:" + icsEsc(ev.location || ""),
      "DESCRIPTION:" + icsEsc((ev.time_note ? ev.time_note + " " : "") + "Infos unter https://clongowes-germany.de/events.html"),
      "END:VEVENT", "END:VCALENDAR"
    ].join("\r\n");
    var a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
    a.download = "clongowes-" + ev.title.toLowerCase().replace(/[^a-z0-9äöüß]+/g, "-") + ".ics";
    document.body.appendChild(a); a.click(); a.remove();
  }
  return { URL: URL_, KEY: KEY, esc: esc, paras: paras, dateLong: dateLong, dateShort: dateShort, time: time,
    upcomingEvents: upcomingEvents, pastEvents: pastEvents, news: news, counts: counts, regState: regState, pill: pill, downloadIcs: downloadIcs };
})();
