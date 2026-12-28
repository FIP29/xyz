# UIU Shuttle Simulator · Phase 1

A browser-based simulation of shuttle operations around United International University in United City, Dhaka. It extends the original Spring Boot project. The orange, silver and black livery follows the supplied bus photos.

## Start

The compiled frontend and local Dhaka map are included. With Java 17 or later, run the supplied JAR from its download folder.

```sh
java -jar UIU-Shuttle-Lines.jar
```

Open [the campus](http://localhost:8080/) or [the supervisor panel](http://localhost:8080/admin.html). Choose another port by adding `--server.port=3000`. A WebGL-enabled browser with hardware acceleration is recommended. No map token or CDN connection is needed.

To build from this source tree with a JDK 17+ and the Maven wrapper, run `./mvnw clean package` on macOS or Linux, or `mvnw.cmd clean package` on Windows. Then run `java -jar target/uiu-shuttle-0.0.1-SNAPSHOT.jar`. Maven needs network access on the first build. If a zip tool loses executable permissions, run `sh mvnw clean package`.

## Check a shuttle line before leaving

Open **Shuttle Lines** without signing in. **From UIU** shows one physical line per destination. **To UIU** shows the city stops separately. The dashboard shortcut highlights a reported outbound line. The map button opens that route.

- Only shuttles marked **Boarding** for the selected direction contribute seats. Subtract occupied seats from the combined vehicle capacities, then compare the remainder with students still waiting. For example, three empty 50-seat buses and 200 waiting students leave 50 people without seats. Exactly 150 waiting leaves no room for a new arrival.
- A supervisor opens **Line counts**, selects a direction and clicks **Count**. Enter students still waiting and passengers aboard each shuttle. Use **Board 1** to transfer one person between those figures, then **Publish count**. Enter zero for a verified empty line. Reports can also be entered before the first bus arrives.
- Counts are manual estimates. Missing or expired reports show a dash. A boarding change requires a new headcount. A report expires after 10 minutes. The student board updates over the existing live connection, with polling during disconnection. App check-ins are separate from physical counts. They do not guarantee seats.
- The demo starts with a sample Kuril count. The simulation uses in-memory storage by default, so a restart resets the counts.

## Try both roles

Use a regular window and a private window for independent logins.

| Demo role | Username or student ID | Password |
| --- | --- | --- |
| Student | 011231001 | student123 |
| Second student | 011231002 | student123 |
| Supervisor | admin | admin123 |

- **Public dashboard** — Drag the campus to orbit. Right-drag to pan, scroll or pinch to zoom, and reset with the crosshair. Click the UIU Campus pin for the gate, sports field and Masjid Al Mustafa viewpoints. Select a shuttle, view routes, or switch between day and night. On small screens, tap Live Shuttles to expand the feed.
- **Student** — Open My stop, select UIU Campus or a city stop and check in. Switching stops gives up the previous place in line. Choose a shuttle to follow it in 3D. The daily timetable uses Dhaka time. Choose Explore campus and an avatar. Move with WASD, the arrow keys or the touch joystick. Drag to look around. Shift increases walking speed. Press Esc to return.
- **Supervisor** — Assign a bus and driver, select the city endpoint and direction, and set the arrival and departure at the starting stop. Save the trip. Boarding holds a bus at the origin, En route starts movement, Delayed pauses it and Arrived puts it at the destination. Scheduled removes it from the live feed. A driver or bus cannot serve two active trips. Use Stops & queues to set traffic, close or reopen a stop, or board the next student in FIFO order.
- **Live update check** — Leave the student's schedule open. In the supervisor window, change a departure time or dispatch state and save. The student's view updates without refreshing. Board the student from Stops & queues and check My stop again.

## Data and limits

The application runs a simulation, with no connection to UIU identity services, official schedules, vehicle trackers or live traffic sensors. Do not rely on it for travel. City locations, example dispatches and drivers are demonstration data. The 3D campus is an exterior reconstruction. Road alignments, waterways and the sports ground follow mapped data. Heights, façades, planting, paths, the distant skyline and interior details are illustrative. GPS tracking uses a separate geographic view. Nearby parked coaches and cars in the campus scene provide scenery. The labeled gate coach reflects a bus boarding at or arriving on campus.

- The seven original route names are modeled as city stops paired with UIU Campus. Paths are examples from OpenStreetMap roads. The same sample line is traversed both ways, including on roads that may be one-way. En route trips repeat until a supervisor changes the status. Dispatch is manual and independent of the scheduled time. Traffic is supervisor-reported. City route traffic controls simulation speed and ETA. Boarding is a separate manual action.
- H2 in-memory mode starts with sample data and public demo credentials. Restarting resets all demo changes. The demo must stay private. The student roster is a small server-side allowlist, with passwords hashed in memory by Spring Security. A real deployment needs university authentication, authorized credentials, verified routes and real telemetry.
- For an empty MySQL database set `SPRING_PROFILES_ACTIVE=mysql`, `MYSQL_URL` (a JDBC URL), `MYSQL_USER`, `MYSQL_PASSWORD`, `SHUTTLE_ADMIN_PASSWORD` and `SHUTTLE_ROSTER`. The roster is a comma-separated set of nine-digit ID and password pairs written as `id:password`. Keep credentials outside source control. The MySQL profile hides demo hints, persists the data and still uses simulated vehicles. Set up migrations and a backup before adapting an existing database.
- The app uses a single Spring instance with an in-process message broker. Anonymous users see public status and approximate coordinates. Individual student queue state, exact simulated coordinates, schedules and staff controls use session-based permissions. Mutation requests require a CSRF token obtained from `GET /api/session`.

## Development

Frontend sources live in `frontend/`. Install dependencies with Node 20+ and `npm ci`. Run `npm run build` after edits and before packaging. The build updates the generated files under `src/main/resources/static/`. Keep the bundled geographic data and campus loading image there.

| Component | File or package |
| --- | --- |
| Campus geometry, vehicles, camera, characters and collision tests | frontend/scene/ |
| Geographic map and projected 3D bus | frontend/geomap.js |
| REST client, authenticated session and STOMP client | frontend/api.js and frontend/socket.js |
| Student dashboard and supervisor workflows | frontend/main.js and frontend/supervisor.js |
| Security, seeding and socket permissions | com.uiu.uiushuttle.config |
| Simulation, sampling and queue operations | com.uiu.uiushuttle.service |
| Geographic paths and packaged vector tiles | src/main/resources/routes.json and static/dhaka/ |

`GET /api/feed` returns the public snapshot. `GET /api/positions` bootstraps signed-in tracking. `/ws` is a native STOMP endpoint. Subscribe to `/topic/updates` for public fleet snapshots and invalidation events, and to `/topic/gps` after sign-in for simulated GPS samples every two seconds. HTTP refresh is a fallback during reconnects. To integrate real hardware, replace the simulation in Fleet with authenticated, timestamped device positions matched by bus ID, keeping the public and private signals separate.

Run `./mvnw test` for session permissions, schedule dispatch, queue ordering, physical line capacity, expiry and GPS sampling. Run `npm test` for collision tests.

## Credits

The supplied shuttle photographs, [United City Live](https://github.com/mdanikhasan-me/United-City-Live) by MD Anik Hasan and the [UIU campus reference](https://uiu.asia/) by Md. Fahim Bin Amin informed the design. The Three.js environment and buses are built programmatically for this project.

The bundled geographic data is © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), licensed under the [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Local vector tiles are from [OpenFreeMap](https://openfreemap.org/) using the [OpenMapTiles](https://openmaptiles.org/) schema. Sample routes use [OSRM](https://project-osrm.org/). The geographic files are included in their reusable form. See `src/main/resources/static/credits.txt` for dependencies and attributions.


## Editing the 3D campus

Start with `frontend/scene/`. The model is built in Three.js with reusable geometry and instanced materials. No separate modelling application is required.

- `district.json` contains the local OpenStreetMap extract in metres. To convert the source sample centred on 23.7975° N, 90.4498° E, subtract 7 m east and 36 m north from its offsets to get E and N. Then use x = 0.974 E + 0.225 N and z = 0.225 E − 0.974 N. Positive y is up. Keep the road indices in `shuttleAccess` in sync if reordering the road arrays.
- `world.js` places roads, the field, coach bays and neighbouring buildings. `architecture.js` defines the academic wings and mosque. Update the collision bounds when changing building footprints. `landscape.js` generates foliage and `finishes.js` loads local textures and controls the sky and lighting.
- `streets.js` converts simulation distances into points along the approach. The 3D buses follow a local approximation for the last 310 m at campus. The separate Live Map uses the full route geometry.
- Run `npm test` and `npm run build` after making changes. The included `campus.webp` is a still from the initial camera position for loading and WebGL fallback. Refresh it when changing that view.

The converted district data is available in this repository under ODbL 1.0, derived from [the UIU map sample](https://uiu.asia/map-data.js) © OpenStreetMap contributors. The sky and surface images were resized from [Poly Haven](https://polyhaven.com/) CC0 assets. See the bundled credits for individual sources.
