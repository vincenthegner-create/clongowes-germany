# clongowes-germany.de

Website von Clongowes Alumni Deutschland. Statische HTML-Seiten, Deployment automatisch über Netlify bei jedem Push auf main.

- `index.html` Startseite mit News und Anmeldeformular
- `events.html` Events, werden aus Supabase geladen
- `admin.html` Admin-Bereich (Login per Magic Link, nur für eingetragene Admins)
- `site.js` gemeinsame Helfer für die öffentlichen Seiten

Daten liegen in Supabase (Frankfurt). Mails laufen über Supabase Edge Functions und Resend.
