/*
 * The webtiles server cut down to one local player, for the macOS app (the
 * twin of windows/LocalServer.cs and android/.../LocalServer.java). Plain
 * POSIX C, so it also builds and runs on Linux for testing (macos/headless.c).
 *
 * It serves the bundled client over http://127.0.0.1:port/ and runs crawl,
 * through crawlhost, for the page's WebSocket. No accounts, spectators or
 * chat; the lobby lists the saved characters and the modes, as the same JSON
 * the webtiles server sends (static/sdc_lobby.js).
 *
 * Access control: any web page in a browser can reach 127.0.0.1 too. Every
 * launch makes a random token; the page URL carries it (?k=...), index.html is
 * only served with it, and the WebSocket needs it plus a loopback Host and
 * Origin (no DNS rebinding, no cross-site pages). Message sizes are capped.
 */
#ifndef SDC_LOCALSERVER_H
#define SDC_LOCALSERVER_H

typedef struct sdc_server sdc_server;

/* web_dir: index.html, game.html, static/, gamedata/
 * host_exe, crawl_exe: crawlhost and crawl
 * work_dir: crawl's -dir (dat/, saves/, rcs/, morgue/) */
sdc_server *sdc_server_new(const char *web_dir, const char *host_exe,
                           const char *crawl_exe, const char *work_dir);
void sdc_server_set_debug(sdc_server *s, int debug);
/* A label such as "1.7.1-mac.4 \u00b7 Stone Soup 0.35.0" for the lobby's corner. */
void sdc_server_set_version(sdc_server *s, const char *version);

/* Listen on 127.0.0.1:wanted (any free port if taken). Returns the port, or
 * -1 with errno set. */
int sdc_server_start(sdc_server *s, int wanted);
const char *sdc_server_token(sdc_server *s);
int sdc_server_port(sdc_server *s);

/* Compile crawl's level and text databases in the background on first start,
 * so "play" doesn't take a minute. */
void sdc_server_prepare_data(sdc_server *s);

int sdc_server_page_connected(sdc_server *s);
int sdc_server_game_running(sdc_server *s);

/* Hang crawl up: it saves and exits. */
void sdc_server_save_and_stop(sdc_server *s);
/* 1 once no game is running, 0 on timeout. */
int sdc_server_wait_game_end(sdc_server *s, int ms);
/* Save, wait up to 10 s for crawl, stop listening. */
void sdc_server_shutdown(sdc_server *s);

#endif
