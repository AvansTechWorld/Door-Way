# Door-Way

Offline logger for library in/out and event attendance. Runs in any browser, keeps everything on the device it runs on. No server, no accounts, no outside services.

**Use:** pick *Library in / out* or *Event attendance*, type an ID or a few letters of a name, press Enter. Library: first entry checks in, second checks out. Event: once = attended. Visitors tap *Guest? Sign in here*. *Student view* leaves the device for self-service (PIN needed to leave, if set).

**Set up:** host the folder (GitHub Pages: push to `main`), open once online, install from the browser menu. In *Setup > People* import a CSV (`id,name,role,group`) or add people. Optional: closing time, staff PIN.

**Data:** stored in the browser on that device. Download a backup often. *Archive* downloads old entries and removes them so the device stays fast. Data from the previous WPU Logger on the same address is imported automatically.

**Update:** replace the files and bump the version in `sw.js`.

**v2:** themes and your own colour (Setup > Look and feel), friendly greetings, busiest-hour chart and average stay in Records, install button and home-screen shortcuts, entries saved per day so it stays fast as records grow, backup reminder.
