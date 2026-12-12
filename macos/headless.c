/*
 * The macOS app's local server without the window, for testing it on Linux
 * or macOS from a terminal:
 *
 *   sdc-headless GAME_ROOT [PORT]
 *
 * GAME_ROOT holds bin/crawl, bin/crawlhost, crawl/ (crawl's -dir) and web/
 * (the staged client), the layout of the app's Resources/game. Prints the
 * page URL; Ctrl+C saves the game and exits. SDC_VERSION_LABEL, if set, is
 * shown in the lobby's corner, as the app shows its build number there.
 */
#include "localserver.h"

#include <signal.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <unistd.h>

static volatile sig_atomic_t stop;

static void on_signal(int sig)
{
    (void)sig;
    stop = 1;
}

int main(int argc, char **argv)
{
    if (argc < 2)
    {
        fprintf(stderr, "usage: %s GAME_ROOT [PORT]\n", argv[0]);
        return 2;
    }
    char *root = realpath(argv[1], NULL);
    if (!root)
    {
        perror(argv[1]);
        return 1;
    }
    char web[4096], host[4096], crawl[4096], work[4096];
    snprintf(web, sizeof(web), "%s/web", root);
    snprintf(host, sizeof(host), "%s/bin/crawlhost", root);
    snprintf(crawl, sizeof(crawl), "%s/bin/crawl", root);
    snprintf(work, sizeof(work), "%s/crawl", root);

    sdc_server *s = sdc_server_new(web, host, crawl, work);
    sdc_server_set_debug(s, getenv("SDC_DEBUG") != NULL);
    sdc_server_set_version(s, getenv("SDC_VERSION_LABEL")); /* lobby corner */
    int port = sdc_server_start(s, argc > 2 ? atoi(argv[2]) : 47268);
    if (port < 0)
    {
        perror("listen");
        return 1;
    }
    sdc_server_prepare_data(s);
    printf("http://127.0.0.1:%d/?k=%s#lobby\n", port, sdc_server_token(s));
    fflush(stdout);

    signal(SIGINT, on_signal);
    signal(SIGTERM, on_signal);
    while (!stop)
        pause();
    sdc_server_shutdown(s);
    return 0;
}
