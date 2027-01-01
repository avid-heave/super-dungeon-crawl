/*
 * The local webtiles server of the macOS app: see localserver.h. A port of
 * windows/LocalServer.cs to POSIX C (threads, sockets, fork/exec), so the
 * same code runs on macOS and, for testing, on Linux.
 */
#include "localserver.h"

#include <arpa/inet.h>
#include <ctype.h>
#include <dirent.h>
#include <errno.h>
#include <fcntl.h>
#include <netinet/in.h>
#include <netinet/tcp.h>
#include <poll.h>
#include <pthread.h>
#include <signal.h>
#include <stdarg.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <strings.h>
#include <sys/socket.h>
#include <sys/stat.h>
#include <sys/time.h>
#include <sys/types.h>
#include <sys/wait.h>
#include <time.h>
#include <unistd.h>

#define MAX_MESSAGE (8 * 1024 * 1024) /* one WebSocket message */
#define MAX_LINE 16384                /* one HTTP request/header line */

/* ---- string builder ---- */

typedef struct
{
    char *p;
    size_t len, cap;
} sb;

static void sb_grow(sb *b, size_t n)
{
    if (b->len + n + 1 <= b->cap)
        return;
    size_t cap = b->cap ? b->cap : 256;
    while (cap < b->len + n + 1)
        cap *= 2;
    char *p = realloc(b->p, cap);
    if (!p)
        abort();
    b->p = p;
    b->cap = cap;
}

static void sb_addn(sb *b, const char *s, size_t n)
{
    sb_grow(b, n);
    memcpy(b->p + b->len, s, n);
    b->len += n;
    b->p[b->len] = 0;
}

static void sb_add(sb *b, const char *s) { sb_addn(b, s, strlen(s)); }
static void sb_addc(sb *b, char c) { sb_addn(b, &c, 1); }

static void sb_printf(sb *b, const char *fmt, ...)
{
    va_list ap;
    va_start(ap, fmt);
    char tmp[512];
    int n = vsnprintf(tmp, sizeof(tmp), fmt, ap);
    va_end(ap);
    if (n < 0)
        return;
    if ((size_t)n < sizeof(tmp))
    {
        sb_addn(b, tmp, n);
        return;
    }
    sb_grow(b, n);
    va_start(ap, fmt);
    vsnprintf(b->p + b->len, n + 1, fmt, ap);
    va_end(ap);
    b->len += n;
}

static void sb_free(sb *b)
{
    free(b->p);
    b->p = NULL;
    b->len = b->cap = 0;
}

static const char *sb_str(sb *b) { return b->p ? b->p : ""; }

/* s as a JSON string literal (UTF-8 passes through) */
static void sb_json(sb *b, const char *s)
{
    sb_addc(b, '"');
    for (const unsigned char *p = (const unsigned char *)s; *p; p++)
    {
        switch (*p)
        {
        case '"': sb_add(b, "\\\""); break;
        case '\\': sb_add(b, "\\\\"); break;
        case '\n': sb_add(b, "\\n"); break;
        case '\r': sb_add(b, "\\r"); break;
        case '\t': sb_add(b, "\\t"); break;
        default:
            if (*p < 0x20)
                sb_printf(b, "\\u%04x", *p);
            else
                sb_addc(b, (char)*p);
        }
    }
    sb_addc(b, '"');
}

static void sb_html(sb *b, const char *s)
{
    for (; *s; s++)
    {
        switch (*s)
        {
        case '&': sb_add(b, "&amp;"); break;
        case '<': sb_add(b, "&lt;"); break;
        case '>': sb_add(b, "&gt;"); break;
        case '"': sb_add(b, "&quot;"); break;
        case '\'': sb_add(b, "&#39;"); break;
        default: sb_addc(b, *s);
        }
    }
}

static void sb_utf8(sb *b, uint32_t cp)
{
    char u[4];
    if (cp < 0x80)
        sb_addc(b, (char)cp);
    else if (cp < 0x800)
    {
        u[0] = (char)(0xC0 | (cp >> 6));
        u[1] = (char)(0x80 | (cp & 0x3F));
        sb_addn(b, u, 2);
    }
    else if (cp < 0x10000)
    {
        u[0] = (char)(0xE0 | (cp >> 12));
        u[1] = (char)(0x80 | ((cp >> 6) & 0x3F));
        u[2] = (char)(0x80 | (cp & 0x3F));
        sb_addn(b, u, 3);
    }
    else
    {
        u[0] = (char)(0xF0 | (cp >> 18));
        u[1] = (char)(0x80 | ((cp >> 12) & 0x3F));
        u[2] = (char)(0x80 | ((cp >> 6) & 0x3F));
        u[3] = (char)(0x80 | (cp & 0x3F));
        sb_addn(b, u, 4);
    }
}

/* ---- minimal JSON reading (only what the messages here need) ---- */

static const char *j_ws(const char *p)
{
    while (*p == ' ' || *p == '\t' || *p == '\n' || *p == '\r')
        p++;
    return p;
}

static const char *j_skip_string(const char *p)
{
    for (p++; *p; p++)
    {
        if (*p == '\\')
        {
            if (!*++p)
                return NULL;
        }
        else if (*p == '"')
            return p + 1;
    }
    return NULL;
}

/* end of the value at p, or NULL if it isn't valid */
static const char *j_skip(const char *p, int depth)
{
    p = j_ws(p);
    if (depth > 100)
        return NULL;
    if (*p == '"')
        return j_skip_string(p);
    if (*p == '{' || *p == '[')
    {
        int obj = *p == '{';
        char close = obj ? '}' : ']';
        p = j_ws(p + 1);
        if (*p == close)
            return p + 1;
        for (;;)
        {
            if (obj)
            {
                if (*p != '"' || !(p = j_skip_string(p)))
                    return NULL;
                p = j_ws(p);
                if (*p++ != ':')
                    return NULL;
            }
            if (!(p = j_skip(p, depth + 1)))
                return NULL;
            p = j_ws(p);
            if (*p == ',')
                p = j_ws(p + 1);
            else if (*p == close)
                return p + 1;
            else
                return NULL;
        }
    }
    const char *start = p;
    while (*p && strchr("+-.0123456789eEtrufalsn", *p))
        p++;
    return p == start ? NULL : p;
}

static int hexdigit(int c)
{
    if (c >= '0' && c <= '9') return c - '0';
    if (c >= 'a' && c <= 'f') return c - 'a' + 10;
    if (c >= 'A' && c <= 'F') return c - 'A' + 10;
    return -1;
}

static int hex4(const char *p, uint32_t *out)
{
    uint32_t v = 0;
    for (int i = 0; i < 4; i++)
    {
        int d = hexdigit((unsigned char)p[i]);
        if (d < 0)
            return 0;
        v = v * 16 + d;
    }
    *out = v;
    return 1;
}

/* decode the JSON string at p into out (appended); 0 if p isn't a string */
static int j_string(const char *p, sb *out)
{
    p = j_ws(p);
    if (*p != '"')
        return 0;
    for (p++; *p && *p != '"'; p++)
    {
        if (*p != '\\')
        {
            sb_addc(out, *p);
            continue;
        }
        p++;
        switch (*p)
        {
        case 'n': sb_addc(out, '\n'); break;
        case 'r': sb_addc(out, '\r'); break;
        case 't': sb_addc(out, '\t'); break;
        case 'b': sb_addc(out, '\b'); break;
        case 'f': sb_addc(out, '\f'); break;
        case 'u':
        {
            uint32_t cp, lo;
            if (!hex4(p + 1, &cp))
                return 0;
            p += 4;
            if (cp >= 0xD800 && cp <= 0xDBFF && p[1] == '\\' && p[2] == 'u'
                && hex4(p + 3, &lo) && lo >= 0xDC00 && lo <= 0xDFFF)
            {
                cp = 0x10000 + ((cp - 0xD800) << 10) + (lo - 0xDC00);
                p += 6;
            }
            if (cp >= 0xD800 && cp <= 0xDFFF)
                cp = 0xFFFD; /* lone surrogate */
            sb_utf8(out, cp);
            break;
        }
        case 0: return 0;
        default: sb_addc(out, *p); /* \" \\ \/ */
        }
    }
    return *p == '"';
}

/* the value of key in the object at obj (NULL if absent) */
static const char *j_find(const char *obj, const char *key)
{
    obj = j_ws(obj);
    if (*obj != '{')
        return NULL;
    const char *p = j_ws(obj + 1);
    sb k = {0};
    while (*p == '"')
    {
        k.len = 0;
        if (!j_string(p, &k))
            break;
        p = j_ws(j_skip_string(p));
        if (*p++ != ':')
            break;
        p = j_ws(p);
        if (strcmp(sb_str(&k), key) == 0)
        {
            sb_free(&k);
            return p;
        }
        if (!(p = j_skip(p, 0)))
            break;
        p = j_ws(p);
        if (*p != ',')
            break;
        p = j_ws(p + 1);
    }
    sb_free(&k);
    return NULL;
}

/* string member of obj into out; 0 if missing or not a string */
static int j_get_string(const char *obj, const char *key, sb *out)
{
    const char *v = j_find(obj, key);
    return v && j_string(v, out);
}

static int j_is(const char *v, const char *lit)
{
    return v && strncmp(j_ws(v), lit, strlen(lit)) == 0;
}

/* ---- SHA-1 and base64 (the WebSocket handshake) ---- */

typedef struct
{
    uint32_t h[5];
    uint64_t len;
    unsigned char buf[64];
    size_t n;
} sha1_ctx;

#define ROL(v, b) (((v) << (b)) | ((v) >> (32 - (b))))

static void sha1_block(sha1_ctx *c, const unsigned char *p)
{
    uint32_t w[80];
    for (int i = 0; i < 16; i++)
        w[i] = (uint32_t)p[i * 4] << 24 | (uint32_t)p[i * 4 + 1] << 16
             | (uint32_t)p[i * 4 + 2] << 8 | p[i * 4 + 3];
    for (int i = 16; i < 80; i++)
        w[i] = ROL(w[i - 3] ^ w[i - 8] ^ w[i - 14] ^ w[i - 16], 1);
    uint32_t a = c->h[0], b = c->h[1], cc = c->h[2], d = c->h[3], e = c->h[4];
    for (int i = 0; i < 80; i++)
    {
        uint32_t f, k;
        if (i < 20) { f = (b & cc) | (~b & d); k = 0x5A827999; }
        else if (i < 40) { f = b ^ cc ^ d; k = 0x6ED9EBA1; }
        else if (i < 60) { f = (b & cc) | (b & d) | (cc & d); k = 0x8F1BBCDC; }
        else { f = b ^ cc ^ d; k = 0xCA62C1D6; }
        uint32_t t = ROL(a, 5) + f + e + k + w[i];
        e = d; d = cc; cc = ROL(b, 30); b = a; a = t;
    }
    c->h[0] += a; c->h[1] += b; c->h[2] += cc; c->h[3] += d; c->h[4] += e;
}

static void sha1(const void *data, size_t len, unsigned char out[20])
{
    sha1_ctx c = { { 0x67452301, 0xEFCDAB89, 0x98BADCFE, 0x10325476, 0xC3D2E1F0 }, 0, {0}, 0 };
    const unsigned char *p = data;
    c.len = (uint64_t)len * 8;
    while (len >= 64)
    {
        sha1_block(&c, p);
        p += 64;
        len -= 64;
    }
    unsigned char last[128] = {0};
    memcpy(last, p, len);
    last[len] = 0x80;
    size_t total = len + 9 <= 64 ? 64 : 128;
    for (int i = 0; i < 8; i++)
        last[total - 1 - i] = (unsigned char)(c.len >> (8 * i));
    sha1_block(&c, last);
    if (total == 128)
        sha1_block(&c, last + 64);
    for (int i = 0; i < 5; i++)
    {
        out[i * 4] = (unsigned char)(c.h[i] >> 24);
        out[i * 4 + 1] = (unsigned char)(c.h[i] >> 16);
        out[i * 4 + 2] = (unsigned char)(c.h[i] >> 8);
        out[i * 4 + 3] = (unsigned char)c.h[i];
    }
}

static void base64(const unsigned char *in, size_t n, sb *out)
{
    static const char t[] =
        "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    for (size_t i = 0; i < n; i += 3)
    {
        uint32_t v = (uint32_t)in[i] << 16;
        if (i + 1 < n) v |= (uint32_t)in[i + 1] << 8;
        if (i + 2 < n) v |= in[i + 2];
        sb_addc(out, t[(v >> 18) & 63]);
        sb_addc(out, t[(v >> 12) & 63]);
        sb_addc(out, i + 1 < n ? t[(v >> 6) & 63] : '=');
        sb_addc(out, i + 2 < n ? t[v & 63] : '=');
    }
}

/* ---- the server ---- */

typedef struct save_info
{
    struct save_info *next;
    char *path;
    struct timespec mtime;
    char *game_type, *short_desc;
} save_info;

struct sdc_server
{
    char *web_dir, *host_exe, *crawl_exe, *work_dir;
    char *version;             /* shown in the lobby's corner, or NULL */
    char **envp;               /* ours, with a UTF-8 LANG for crawl */
    char token[49];
    int listen_fd, port, debug;

    /* Lock order: gate, then send_lock, then ws_lock. */
    pthread_mutex_t gate;      /* the game: pid, its stdin, exit reason */
    pthread_cond_t game_cond;  /* signalled when a game ends */
    pid_t game_pid;            /* crawlhost of the running game, or -1 */
    int game_in;               /* its stdin, -1 once hung up */
    char *exit_reason;
    int stopping;              /* shutting down: no lobby after the game */
    char *last_played;         /* "<mode>~<name>", for the old "#play-local" */

    pthread_mutex_t send_lock; /* one WebSocket frame at a time */
    pthread_mutex_t ws_lock;   /* ws_fd */
    int ws_fd;                 /* the page's WebSocket, or -1 */

    pthread_mutex_t prep_lock; /* the game data cache build */
    pthread_cond_t prep_cond;
    int preparing;

    pthread_mutex_t cache_lock;
    save_info *cache;          /* crawl -save-json results by file + mtime */
};

static void dlog(sdc_server *s, const char *fmt, ...)
{
    if (!s->debug)
        return;
    va_list ap;
    va_start(ap, fmt);
    vfprintf(stderr, fmt, ap);
    va_end(ap);
    fputc('\n', stderr);
}

/* sdc-page.log in the saves folder: when the game sends item data and
 * description popups, and what the page did with them (its "sdc_log"
 * messages). For finding why the stat sheet sometimes doesn't show on a
 * Mac (session 08). Kept small: moved to .old past 512 KB. */
static pthread_mutex_t plog_lock = PTHREAD_MUTEX_INITIALIZER;

static void plog(sdc_server *s, const char *who, const char *fmt, ...)
{
    if (!s->work_dir)
        return;
    pthread_mutex_lock(&plog_lock);
    char path[4096], old[4200];
    snprintf(path, sizeof(path), "%s/sdc-page.log", s->work_dir);
    struct stat st;
    if (stat(path, &st) == 0 && st.st_size > 512 * 1024)
    {
        snprintf(old, sizeof(old), "%s.old", path);
        rename(path, old);
    }
    FILE *f = fopen(path, "a");
    if (f)
    {
        struct timeval tv;
        gettimeofday(&tv, NULL);
        struct tm tm;
        localtime_r(&tv.tv_sec, &tm);
        fprintf(f, "%02d:%02d:%02d.%03d %s ", tm.tm_hour, tm.tm_min, tm.tm_sec,
                (int)(tv.tv_usec / 1000), who);
        va_list ap;
        va_start(ap, fmt);
        vfprintf(f, fmt, ap);
        va_end(ap);
        fputc('\n', f);
        fclose(f);
    }
    pthread_mutex_unlock(&plog_lock);
}

static char *xstrdup(const char *s)
{
    char *d = strdup(s ? s : "");
    if (!d)
        abort();
    return d;
}

static void cloexec(int fd)
{
    if (fd >= 0)
        fcntl(fd, F_SETFD, FD_CLOEXEC);
}

static int write_all(int fd, const void *buf, size_t len)
{
    const char *p = buf;
    while (len > 0)
    {
        ssize_t n = write(fd, p, len);
        if (n < 0)
        {
            if (errno == EINTR)
                continue;
            return -1;
        }
        p += n;
        len -= (size_t)n;
    }
    return 0;
}

static void mkdirs(const char *path)
{
    char *p = xstrdup(path);
    for (char *q = p + 1; *q; q++)
        if (*q == '/')
        {
            *q = 0;
            mkdir(p, 0755);
            *q = '/';
        }
    mkdir(p, 0755);
    free(p);
}

static void start_thread(void *(*fn)(void *), void *arg)
{
    pthread_t t;
    pthread_attr_t a;
    pthread_attr_init(&a);
    pthread_attr_setdetachstate(&a, PTHREAD_CREATE_DETACHED);
    if (pthread_create(&t, &a, fn, arg) != 0)
        fprintf(stderr, "sdc: can't start a thread\n");
    pthread_attr_destroy(&a);
}

static void random_token(char out[49])
{
    unsigned char r[24];
    int fd = open("/dev/urandom", O_RDONLY);
    if (fd < 0 || read(fd, r, sizeof(r)) != (ssize_t)sizeof(r))
    {
        /* no urandom: refuse to run with a guessable token */
        fprintf(stderr, "sdc: /dev/urandom unavailable\n");
        abort();
    }
    close(fd);
    for (int i = 0; i < 24; i++)
        snprintf(out + i * 2, 3, "%02x", r[i]);
}

extern char **environ;

/* the environment for crawl and crawlhost: ours with LANG set to a UTF-8
 * locale (crawl refuses webtiles without one, and an app started from the
 * Finder has no LANG at all) */
static char **make_env(const char *work_dir)
{
    size_t n = 0;
    while (environ[n])
        n++;
    char **env = calloc(n + 3, sizeof(char *));
    if (!env)
        abort();
    size_t k = 0;
    for (size_t i = 0; i < n; i++)
        if (strncmp(environ[i], "LANG=", 5) != 0 && strncmp(environ[i], "LC_ALL=", 7) != 0)
            env[k++] = environ[i];
#ifdef __APPLE__
    env[k++] = "LANG=en_US.UTF-8";
#else
    env[k++] = "LANG=C.UTF-8";
#endif
    /* crawl copies each save it writes into <saves folder>/Backups (the
     * fork's sdc-backups patch; normal games only) */
    sb b = {0};
    sb_printf(&b, "SDC_BACKUP_DIR=%s/Backups", work_dir);
    env[k++] = b.p;
    env[k] = NULL;
    return env;
}

sdc_server *sdc_server_new(const char *web_dir, const char *host_exe,
                           const char *crawl_exe, const char *work_dir)
{
    sdc_server *s = calloc(1, sizeof(*s));
    if (!s)
        abort();
    s->web_dir = xstrdup(web_dir);
    s->host_exe = xstrdup(host_exe);
    s->crawl_exe = xstrdup(crawl_exe);
    s->work_dir = xstrdup(work_dir);
    random_token(s->token);
    s->envp = make_env(s->work_dir);
    s->listen_fd = -1;
    s->game_pid = -1;
    s->game_in = -1;
    s->ws_fd = -1;
    pthread_mutex_init(&s->gate, NULL);
    pthread_cond_init(&s->game_cond, NULL);
    pthread_mutex_init(&s->send_lock, NULL);
    pthread_mutex_init(&s->ws_lock, NULL);
    pthread_mutex_init(&s->prep_lock, NULL);
    pthread_cond_init(&s->prep_cond, NULL);
    pthread_mutex_init(&s->cache_lock, NULL);
    return s;
}

void sdc_server_set_debug(sdc_server *s, int debug) { s->debug = debug; }
void sdc_server_set_version(sdc_server *s, const char *version)
{
    free(s->version);
    s->version = version && *version ? strdup(version) : NULL;
}
const char *sdc_server_token(sdc_server *s) { return s->token; }
int sdc_server_port(sdc_server *s) { return s->port; }

int sdc_server_page_connected(sdc_server *s)
{
    pthread_mutex_lock(&s->ws_lock);
    int r = s->ws_fd >= 0;
    pthread_mutex_unlock(&s->ws_lock);
    return r;
}

int sdc_server_game_running(sdc_server *s)
{
    pthread_mutex_lock(&s->gate);
    int r = s->game_pid > 0;
    pthread_mutex_unlock(&s->gate);
    return r;
}

/* ---- child processes ---- */

/* Run argv[0] in the work dir. *in_fd / *out_fd (if not NULL) get pipes to
 * its stdin / stdout; otherwise those are /dev/null. stderr is inherited. */
static pid_t run(sdc_server *s, char *const argv[], int *in_fd, int *out_fd)
{
    int in[2] = { -1, -1 }, out[2] = { -1, -1 };
    if ((in_fd && pipe(in) < 0) || (out_fd && pipe(out) < 0))
        return -1;
    cloexec(in[0]); cloexec(in[1]); cloexec(out[0]); cloexec(out[1]);
    long maxfd = sysconf(_SC_OPEN_MAX);
    if (maxfd < 0 || maxfd > 4096)
        maxfd = 4096;

    pid_t pid = fork();
    if (pid == 0)
    {
        /* only async-signal-safe calls from here on */
        if (chdir(s->work_dir) < 0)
            _exit(127);
        int null = open("/dev/null", O_RDWR);
        dup2(in_fd ? in[0] : null, 0);
        dup2(out_fd ? out[1] : null, 1);
        for (int fd = 3; fd < maxfd; fd++)
            close(fd);
        execve(argv[0], argv, s->envp);
        _exit(127);
    }
    if (in_fd) close(in[0]);
    if (out_fd) close(out[1]);
    if (pid < 0)
    {
        if (in_fd) close(in[1]);
        if (out_fd) close(out[0]);
        return -1;
    }
    if (in_fd) *in_fd = in[1];
    if (out_fd) *out_fd = out[0];
    return pid;
}

/* "<work_dir>/" (what crawl's -dir wants) */
static void dir_arg(sdc_server *s, sb *out)
{
    sb_add(out, s->work_dir);
    if (out->len == 0 || out->p[out->len - 1] != '/')
        sb_addc(out, '/');
}

static void *prepare_thread(void *arg)
{
    sdc_server *s = arg;
    sb dir = {0}, marker = {0};
    dir_arg(s, &dir);
    sb_printf(&marker, "%s/saves/.prepared", s->work_dir);
    char *argv[] = { s->host_exe, s->work_dir, s->crawl_exe, "-dir", dir.p,
                     "-builddb", NULL };
    int in, out;
    /* crawlhost's stdin stays open until crawl is done: EOF there hangs
     * crawl up */
    pid_t pid = run(s, argv, &in, &out);
    int code = -1;
    if (pid > 0)
    {
        /* crawlhost's last line is "X <crawl's exit code>" */
        FILE *f = fdopen(out, "r");
        char *line = NULL;
        size_t cap = 0;
        while (f && getline(&line, &cap, f) > 0)
            if (line[0] == 'X' && line[1] == ' ')
                code = atoi(line + 2);
        free(line);
        if (f) fclose(f); else close(out);
        close(in);
        int status;
        while (waitpid(pid, &status, 0) < 0 && errno == EINTR)
            ;
    }
    if (code == 0)
    {
        sb saves = {0};
        sb_printf(&saves, "%s/saves", s->work_dir);
        mkdirs(saves.p);
        sb_free(&saves);
        int fd = open(marker.p, O_WRONLY | O_CREAT | O_TRUNC, 0644);
        if (fd >= 0)
            close(fd);
    }
    else
        dlog(s, "builddb failed (%d)", code);
    sb_free(&dir);
    sb_free(&marker);
    dlog(s, "game data prepared (%d)", code);
    pthread_mutex_lock(&s->prep_lock);
    s->preparing = 0;
    pthread_cond_broadcast(&s->prep_cond);
    pthread_mutex_unlock(&s->prep_lock);
    return NULL;
}

void sdc_server_prepare_data(sdc_server *s)
{
    sb marker = {0};
    sb_printf(&marker, "%s/saves/.prepared", s->work_dir);
    int done = access(marker.p, F_OK) == 0;
    sb_free(&marker);
    if (done)
        return;
    pthread_mutex_lock(&s->prep_lock);
    s->preparing = 1;
    pthread_mutex_unlock(&s->prep_lock);
    start_thread(prepare_thread, s);
}

static void wait_prepared(sdc_server *s)
{
    pthread_mutex_lock(&s->prep_lock);
    while (s->preparing)
        pthread_cond_wait(&s->prep_cond, &s->prep_lock);
    pthread_mutex_unlock(&s->prep_lock);
}

/* ---- WebSocket output ---- */

static int ws_frame(int fd, int opcode, const char *data, size_t len)
{
    unsigned char h[10];
    size_t hl;
    h[0] = (unsigned char)(0x80 | opcode);
    if (len < 126)
    {
        h[1] = (unsigned char)len;
        hl = 2;
    }
    else if (len < 65536)
    {
        h[1] = 126;
        h[2] = (unsigned char)(len >> 8);
        h[3] = (unsigned char)len;
        hl = 4;
    }
    else
    {
        h[1] = 127;
        for (int i = 0; i < 8; i++)
            h[2 + i] = (unsigned char)((uint64_t)len >> (56 - 8 * i));
        hl = 10;
    }
    if (write_all(fd, h, hl) < 0)
        return -1;
    return len ? write_all(fd, data, len) : 0;
}

/* Length of the UTF-8 character at p, or 0 if the bytes there aren't one
 * (stray or missing continuation bytes, overlong forms, surrogates). */
static int utf8_char(const unsigned char *p)
{
    if (p[0] < 0x80)
        return 1;
    int n = p[0] >= 0xC2 && p[0] <= 0xDF ? 2
          : (p[0] & 0xF0) == 0xE0 ? 3
          : p[0] >= 0xF0 && p[0] <= 0xF4 ? 4 : 0;
    for (int i = 1; i < n; i++)     /* stops at the string's end: 0 fails */
        if ((p[i] & 0xC0) != 0x80)
            return 0;
    if ((p[0] == 0xE0 && p[1] < 0xA0) || (p[0] == 0xED && p[1] > 0x9F)
        || (p[0] == 0xF0 && p[1] < 0x90) || (p[0] == 0xF4 && p[1] > 0x8F))
        return 0;
    return n;
}

/* A browser drops the whole connection over one byte that isn't UTF-8, and
 * again on every reload if crawl keeps sending it, which locks the player
 * out of a running game (1.6.2). So such bytes go out as '?'. Returns NULL
 * if msg is fine, as it nearly always is, else a repaired copy. */
static char *repair_utf8(sdc_server *s, const char *msg)
{
    const unsigned char *p = (const unsigned char *)msg;
    int n;
    while (*p && (n = utf8_char(p)))
        p += n;
    if (!*p)
        return NULL;
    size_t at = (size_t)((const char *)p - msg), from = at > 60 ? at - 60 : 0;
    char *fixed = xstrdup(msg);
    for (unsigned char *q = (unsigned char *)fixed + at; *q; q += n)
        if (!(n = utf8_char(q)))
        {
            *q = '?';
            n = 1;
        }
    plog(s, "game", "repaired text that isn't UTF-8, byte %zu: %.120s", at, fixed + from);
    return fixed;
}

static void send_text(sdc_server *s, const char *msg)
{
    char *fixed = repair_utf8(s, msg);
    if (fixed)
        msg = fixed;
    pthread_mutex_lock(&s->send_lock);
    pthread_mutex_lock(&s->ws_lock);
    int fd = s->ws_fd;
    pthread_mutex_unlock(&s->ws_lock);
    /* the socket's own thread closes it only while holding send_lock, so fd
     * stays ours until we let go */
    if (fd >= 0 && ws_frame(fd, 1, msg, strlen(msg)) < 0)
        shutdown(fd, SHUT_RDWR);
    pthread_mutex_unlock(&s->send_lock);
    free(fixed);
}

/* {"msg":type, k1:v1, ...}: values are raw JSON, the list ends with NULL */
static void send_msg(sdc_server *s, const char *type, ...)
{
    sb b = {0};
    sb_add(&b, "{\"msg\":");
    sb_json(&b, type);
    va_list ap;
    va_start(ap, type);
    const char *k;
    while ((k = va_arg(ap, const char *)))
    {
        const char *v = va_arg(ap, const char *);
        sb_addc(&b, ',');
        sb_json(&b, k);
        sb_addc(&b, ':');
        sb_add(&b, v);
    }
    va_end(ap);
    sb_addc(&b, '}');
    send_text(s, b.p);
    sb_free(&b);
}

/* a JSON string literal, in a static-free buffer the caller frees */
static char *Q(const char *str)
{
    sb b = {0};
    sb_json(&b, str);
    return b.p;
}

/* ---- lobby ---- */

static const struct
{
    const char *id, *label, *opt;
} modes[] = {
    { "normal", "Dungeon Crawl", NULL },
    { "seeded", "Seeded", "-seed" },
    { "descent", "Descent", "-descent" },
    { "tutorial", "Tutorial", "-tutorial" },
    { "sprint", "Sprint", "-sprint" },
};
#define NMODES (sizeof(modes) / sizeof(modes[0]))

static int find_mode(const char *id)
{
    for (size_t i = 0; i < NMODES; i++)
        if (strcmp(modes[i].id, id) == 0)
            return (int)i;
    return -1;
}

static int good_name(const char *n)
{
    size_t len = strlen(n);
    if (len == 0 || len > 20)
        return 0;
    for (; *n; n++)
        if (!(isascii((unsigned char)*n) && (isalnum((unsigned char)*n) || *n == '-' || *n == '_')))
            return 0;
    return 1;
}

/* crawl -save-json for one save file. Fills game_type / short_desc and
 * returns 1 if crawl described it; *loadable is 0 for a save that is in use. */
static int read_save_info(sdc_server *s, const char *path, sb *game_type,
                          sb *short_desc, int *loadable)
{
    struct stat st;
    if (stat(path, &st) < 0)
        return 0;
#ifdef __APPLE__
    struct timespec mtime = st.st_mtimespec;
#else
    struct timespec mtime = st.st_mtim;
#endif
    pthread_mutex_lock(&s->cache_lock);
    for (save_info *c = s->cache; c; c = c->next)
        if (strcmp(c->path, path) == 0 && c->mtime.tv_sec == mtime.tv_sec
            && c->mtime.tv_nsec == mtime.tv_nsec)
        {
            sb_add(game_type, c->game_type);
            sb_add(short_desc, c->short_desc);
            *loadable = 1;
            pthread_mutex_unlock(&s->cache_lock);
            return 1;
        }
    pthread_mutex_unlock(&s->cache_lock);

    sb dir = {0}, out = {0};
    dir_arg(s, &dir);
    char *argv[] = { s->crawl_exe, "-dir", dir.p, "-save-json", (char *)path, NULL };
    int fd;
    pid_t pid = run(s, argv, NULL, &fd);
    int ok = 0;
    if (pid > 0)
    {
        struct timeval start, now;
        gettimeofday(&start, NULL);
        char buf[4096];
        for (;;)
        {
            gettimeofday(&now, NULL);
            long left = 15000 - ((now.tv_sec - start.tv_sec) * 1000
                                 + (now.tv_usec - start.tv_usec) / 1000);
            struct pollfd p = { fd, POLLIN, 0 };
            if (left <= 0 || poll(&p, 1, (int)left) == 0)
            {
                kill(pid, SIGKILL);
                break;
            }
            ssize_t n = read(fd, buf, sizeof(buf));
            if (n < 0 && errno == EINTR)
                continue;
            if (n <= 0)
            {
                ok = 1;
                break;
            }
            if (out.len < 1024 * 1024)
                sb_addn(&out, buf, (size_t)n);
        }
        close(fd);
        int status;
        while (waitpid(pid, &status, 0) < 0 && errno == EINTR)
            ;
    }
    sb_free(&dir);

    int found = 0;
    *loadable = 0;
    /* {"<slot>": {"loadable": true, "game_type": "...", "short_desc": "..."}} */
    const char *p = ok ? j_ws(sb_str(&out)) : "";
    if (*p == '{')
    {
        p = j_ws(p + 1);
        if (*p == '"' && (p = j_skip_string(p)))
        {
            p = j_ws(p);
            if (*p == ':')
            {
                const char *slot = j_ws(p + 1);
                if (*slot == '{')
                {
                    found = 1;
                    j_get_string(slot, "game_type", game_type);
                    j_get_string(slot, "short_desc", short_desc);
                    /* false while the save is in use */
                    *loadable = !j_is(j_find(slot, "loadable"), "false");
                }
            }
        }
    }
    sb_free(&out);
    if (!found)
        dlog(s, "save-json: no answer for %s", path);
    if (found && *loadable)
    {
        save_info *c = calloc(1, sizeof(*c));
        c->path = xstrdup(path);
        c->mtime = mtime;
        c->game_type = xstrdup(sb_str(game_type));
        c->short_desc = xstrdup(sb_str(short_desc));
        pthread_mutex_lock(&s->cache_lock);
        c->next = s->cache;
        s->cache = c;
        pthread_mutex_unlock(&s->cache_lock);
    }
    return found;
}

static int cmp_str(const void *a, const void *b)
{
    return strcmp(*(char *const *)a, *(char *const *)b);
}

/* the *.cs files in dir, sorted; *count of them (free each and the list) */
static char **list_saves(const char *dir, size_t *count)
{
    char **list = NULL;
    size_t n = 0, cap = 0;
    DIR *d = opendir(dir);
    struct dirent *e;
    while (d && (e = readdir(d)))
    {
        size_t len = strlen(e->d_name);
        if (len <= 3 || len > 200 || strcmp(e->d_name + len - 3, ".cs") != 0
            || e->d_name[0] == '.')   /* Backups' ".hold.cs" */
            continue;
        if (n == cap)
        {
            cap = cap ? cap * 2 : 16;
            char **l = realloc(list, cap * sizeof(char *));
            if (!l)
                abort();
            list = l;
        }
        list[n++] = xstrdup(e->d_name);
    }
    if (d)
        closedir(d);
    if (n)
        qsort(list, n, sizeof(char *), cmp_str);
    *count = n;
    return list;
}

/* ---- character pictures (session 16) ----
 * The game page sends the running character's map sprite (its body and
 * worn gear) as "sdc_portrait" {png: "data:image/png;base64,..."} whenever
 * it changes. It is kept beside the character's save as NAME.sdc-portrait
 * (the data URL as text) and sent in the lobby, where the last played
 * character's card shows it. */
static char *read_small_file(const char *path);

static int good_portrait(const char *p, size_t len)
{
    static const char pre[] = "data:image/png;base64,";
    if (!p || len <= sizeof(pre) || len > 60000 || strncmp(p, pre, sizeof(pre) - 1) != 0)
        return 0;
    for (size_t i = sizeof(pre) - 1; i < len; i++)
    {
        unsigned char c = (unsigned char)p[i];
        if (!(isascii(c) && (isalnum(c) || c == '+' || c == '/' || c == '=')))
            return 0;
    }
    return 1;
}

/* "X.cs" -> "X.sdc-portrait" */
static void portrait_path(const char *cs, sb *out)
{
    size_t n = strlen(cs);
    sb_addn(out, cs, n > 3 ? n - 3 : n);
    sb_add(out, ".sdc-portrait");
}

/* the page's picture of the character now playing (never one it names) */
static void save_portrait(sdc_server *s, const char *png, size_t len)
{
    if (!good_portrait(png, len))
        return;
    char game[128] = "";
    pthread_mutex_lock(&s->gate);
    if (s->game_pid > 0 && s->last_played && strlen(s->last_played) < sizeof(game))
        strcpy(game, s->last_played);
    pthread_mutex_unlock(&s->gate);
    char *sep = strchr(game, '~');
    if (!sep)
        return;
    *sep = 0;
    const char *mode = game, *name = sep + 1;
    if (!good_name(name))
        return;
    const char *sub = !strcmp(mode, "sprint") || !strcmp(mode, "descent") ? mode : "";
    sb cs = {0}, pp = {0}, tmp = {0};
    sb_printf(&cs, "%s/saves%s%s/%s.cs", s->work_dir, sub[0] ? "/" : "", sub, name);
    portrait_path(cs.p, &pp);
    sb_printf(&tmp, "%s.tmp", pp.p);
    FILE *f = fopen(tmp.p, "w");
    if (!f || fwrite(png, 1, len, f) != len || fclose(f) != 0 || rename(tmp.p, pp.p) != 0)
        unlink(tmp.p);
    sb_free(&cs);
    sb_free(&pp);
    sb_free(&tmp);
}

/* when a game ends without a save (died, quit...), its picture goes too, so
 * a new character with the same name doesn't show the old one */
static void drop_orphan_portrait(sdc_server *s, const char *last_played)
{
    char game[128];
    if (!last_played || strlen(last_played) >= sizeof(game))
        return;
    strcpy(game, last_played);
    char *sep = strchr(game, '~');
    if (!sep || !good_name(sep + 1))
        return;
    *sep = 0;
    const char *sub = !strcmp(game, "sprint") || !strcmp(game, "descent") ? game : "";
    sb cs = {0}, pp = {0};
    sb_printf(&cs, "%s/saves%s%s/%s.cs", s->work_dir, sub[0] ? "/" : "", sub, sep + 1);
    portrait_path(cs.p, &pp);
    struct stat st;
    if (stat(cs.p, &st) != 0)
        unlink(pp.p);
    sb_free(&cs);
    sb_free(&pp);
}

/* every save (saves/, saves/sprint/, saves/descent/) as the lobby's "chars",
 * with each save's modification time ("time") and picture ("portrait") */
static void saved_characters(sdc_server *s, sb *out)
{
    static const char *subs[] = { "", "sprint", "descent" };
    int first = 1;
    sb_addc(out, '[');
    for (size_t i = 0; i < 3; i++)
    {
        sb dir = {0};
        sb_printf(&dir, "%s/saves%s%s", s->work_dir, subs[i][0] ? "/" : "", subs[i]);
        size_t n;
        char **list = list_saves(dir.p, &n);
        for (size_t j = 0; j < n; j++)
        {
            sb path = {0}, type = {0}, desc = {0};
            sb_printf(&path, "%s/%s", dir.p, list[j]);
            char name[256];
            snprintf(name, sizeof(name), "%s", list[j]);
            name[strlen(name) - 3] = 0;
            int loadable = 1;
            int known = read_save_info(s, path.p, &type, &desc, &loadable);
            const char *mode = type.len ? type.p : (subs[i][0] ? subs[i] : "normal");
            const char *game = find_mode(mode) >= 0 ? mode : "normal";
            if (!first)
                sb_addc(out, ',');
            first = 0;
            sb_add(out, "{\"name\":");
            sb_json(out, name);
            sb_add(out, ",\"mode\":");
            sb_json(out, mode);
            sb_add(out, ",\"game\":");
            sb_json(out, game);
            sb_add(out, ",\"desc\":");
            sb_json(out, sb_str(&desc));
            sb_add(out, ",\"playing\":");
            sb_add(out, known && !loadable ? "true" : "false");
            /* when it was last saved (crawl saves on every exit and on
             * loading): the main menu puts the last played first */
            struct stat st;
            if (stat(path.p, &st) == 0)
                sb_printf(out, ",\"time\":%lld", (long long)st.st_mtime);
            sb pp = {0};
            portrait_path(path.p, &pp);
            char *pic = read_small_file(pp.p);
            if (pic && good_portrait(pic, strlen(pic)))
            {
                sb_add(out, ",\"portrait\":");
                sb_json(out, pic);
            }
            free(pic);
            sb_free(&pp);
            sb_addc(out, '}');
            sb_free(&path);
            sb_free(&type);
            sb_free(&desc);
            free(list[j]);
        }
        free(list);
        sb_free(&dir);
    }
    sb_addc(out, ']');
}

/* ---- save backups (sessions 09 and 11) ----
 * crawl (sdc-backups.cc) copies saves to Backups/NAME/"YYYY-MM-DD HH-MM-SS
 * PLACE XLn SpBg.cs" with a .json label (place, xl, turn, why, time, and
 * "warn" / "note" when there's something to say), and writes .end.json when
 * a game ends (text, god, runes, played...) and .backed-up when the save
 * adds nothing to the backups. Here: tidy them when a game ends, mark
 * characters that died, list them for the main menu, and restore one.
 * Normal games only. */

static int is_before_restore(const char *f) { return strstr(f, " before restore.") != NULL; }

static void backup_path(sdc_server *s, sb *out, const char *name, const char *file)
{
    sb_printf(out, "%s/Backups/%s%s%s", s->work_dir, name, file ? "/" : "", file ? file : "");
}

/* the label file of a backup: "X.cs" -> "X.json" */
static void label_path(const char *cs, sb *out)
{
    size_t n = strlen(cs);
    sb_addn(out, cs, n > 3 ? n - 3 : n);
    sb_add(out, ".json");
}

/* the pin file of a backup: "X.cs" -> "X.pin" ({"note": ...}; there while
 * the backup is pinned) */
static void pin_path(const char *cs, sb *out)
{
    size_t n = strlen(cs);
    sb_addn(out, cs, n > 3 ? n - 3 : n);
    sb_add(out, ".pin");
}

static void remove_backup(const char *dir, const char *file)
{
    sb p = {0}, l = {0}, pn = {0};
    sb_printf(&p, "%s/%s", dir, file);
    label_path(p.p, &l);
    pin_path(p.p, &pn);
    unlink(p.p);
    unlink(l.p);
    unlink(pn.p);
    sb_free(&p);
    sb_free(&l);
    sb_free(&pn);
}

static int is_pinned(const char *dir, const char *file)
{
    sb p = {0}, pn = {0};
    sb_printf(&p, "%s/%s", dir, file);
    pin_path(p.p, &pn);
    struct stat st;
    int r = stat(pn.p, &st) == 0;
    sb_free(&p);
    sb_free(&pn);
    return r;
}

/* keep, per character: every pinned copy, then the newest 40 other copies,
 * the newest of each of the last 14 days, and the newest 10 "before
 * restore" copies */
static void prune_backups(sdc_server *s, const char *name)
{
    sb dir = {0};
    backup_path(s, &dir, name, NULL);
    size_t n;
    char **list = list_saves(dir.p, &n);   /* sorted: oldest first */
    char days[14][11];
    int ndays = 0, kept = 0, kept_br = 0;
    time_t now = time(NULL);
    for (size_t i = n; i-- > 0;)
    {
        const char *f = list[i];
        int keep;
        if (is_pinned(dir.p, f))
            keep = 1;
        else if (is_before_restore(f))
            keep = kept_br++ < 10;
        else
        {
            keep = kept++ < 40;
            /* "YYYY-MM-DD ..." : the newest of each recent day */
            struct tm tm = {0};
            if (strlen(f) > 10 && sscanf(f, "%4d-%2d-%2d", &tm.tm_year, &tm.tm_mon, &tm.tm_mday) == 3)
            {
                tm.tm_year -= 1900;
                tm.tm_mon -= 1;
                tm.tm_isdst = -1;
                double age = difftime(now, mktime(&tm));
                int seen = 0;
                for (int d = 0; d < ndays; d++)
                    if (!strncmp(days[d], f, 10))
                        seen = 1;
                if (!seen && age < 14 * 86400.0 && ndays < 14)
                {
                    memcpy(days[ndays], f, 10);
                    days[ndays++][10] = 0;
                    keep = 1;
                }
            }
        }
        if (!keep)
            remove_backup(dir.p, f);
        free(list[i]);
    }
    free(list);
    /* leftovers of an interrupted copy, and a copy set aside at a shop or
     * altar when crawl stopped before deciding */
    DIR *d = opendir(dir.p);
    struct dirent *e;
    while (d && (e = readdir(d)))
    {
        size_t len = strlen(e->d_name);
        if ((len > 4 && !strcmp(e->d_name + len - 4, ".tmp"))
            || !strcmp(e->d_name, ".hold.cs"))
        {
            sb t = {0};
            sb_printf(&t, "%s/%s", dir.p, e->d_name);
            unlink(t.p);
            sb_free(&t);
        }
    }
    if (d)
        closedir(d);
    sb_free(&dir);
}

/* after a normal game ends: note how (died / quit / won) and tidy */
static void backups_game_ended(sdc_server *s, const char *last_played, const char *reason)
{
    if (!last_played || strncmp(last_played, "normal~", 7))
        return;
    const char *name = last_played + 7;
    if (!good_name(name))
        return;
    sb dir = {0}, mark = {0};
    backup_path(s, &dir, name, NULL);
    struct stat st;
    if (stat(dir.p, &st) == 0)
    {
        sb_printf(&mark, "%s/.ended", dir.p);
        if (reason && (!strcmp(reason, "dead") || !strcmp(reason, "quit")
                       || !strcmp(reason, "won") || !strcmp(reason, "bailed out")))
        {
            FILE *f = fopen(mark.p, "w");
            if (f)
            {
                fprintf(f, "{\"how\":\"%s\",\"time\":%ld}\n", reason, (long)time(NULL));
                fclose(f);
            }
        }
        else if (reason && !strcmp(reason, "saved"))
        {
            unlink(mark.p);
            sb endf = {0};
            sb_printf(&endf, "%s/.end.json", dir.p);
            unlink(endf.p);
            sb_free(&endf);
        }
        prune_backups(s, name);
    }
    sb_free(&dir);
    sb_free(&mark);
}

static char *read_small_file(const char *path)
{
    FILE *f = fopen(path, "rb");
    if (!f)
        return NULL;
    sb b = {0};
    char buf[2048];
    size_t n;
    while ((n = fread(buf, 1, sizeof(buf), f)) > 0 && b.len < 65536)
        sb_addn(&b, buf, n);
    fclose(f);
    return b.p ? b.p : xstrdup("");
}

/* a number member of a small JSON object, or def */
static long j_num(const char *obj, const char *key, long def)
{
    const char *v = obj ? j_find(obj, key) : NULL;
    if (!v)
        return def;
    char *e;
    long r = strtol(v, &e, 10);
    return e == v ? def : r;
}

/* the lobby's "backups": [{name, saved, ended, ended_time, end, points:
 * [{file, place, xl, turn, time, why, desc, warn, note, before}]}], newest
 * points first; a character's points only while it has any. "end" (when it
 * ended, from crawl's .end.json): {text, xl, species, job, god, runes,
 * played} or null. */
static void backups_list(sdc_server *s, sb *out)
{
    sb root = {0};
    sb_printf(&root, "%s/Backups", s->work_dir);
    sb_addc(out, '[');
    DIR *d = opendir(root.p);
    struct dirent *e;
    char **names = NULL;
    size_t nn = 0, cap = 0;
    while (d && (e = readdir(d)))
    {
        if (!good_name(e->d_name))
            continue;
        if (nn == cap)
        {
            cap = cap ? cap * 2 : 8;
            names = realloc(names, cap * sizeof(char *));
            if (!names)
                abort();
        }
        names[nn++] = xstrdup(e->d_name);
    }
    if (d)
        closedir(d);
    if (nn)
        qsort(names, nn, sizeof(char *), cmp_str);
    int first = 1;
    for (size_t i = 0; i < nn; i++)
    {
        sb dir = {0}, save = {0}, mark = {0};
        backup_path(s, &dir, names[i], NULL);
        sb_printf(&save, "%s/saves/%s.cs", s->work_dir, names[i]);
        sb_printf(&mark, "%s/.ended", dir.p);
        size_t n;
        char **list = list_saves(dir.p, &n);
        if (n)
        {
            struct stat st;
            int saved = stat(save.p, &st) == 0;
            char *ended = saved ? NULL : read_small_file(mark.p);
            sb how = {0};
            if (ended)
                j_get_string(ended, "how", &how);
            if (!first)
                sb_addc(out, ',');
            first = 0;
            sb_add(out, "{\"name\":");
            sb_json(out, names[i]);
            sb_printf(out, ",\"saved\":%s,\"ended\":", saved ? "true" : "false");
            sb_json(out, sb_str(&how));
            sb_printf(out, ",\"ended_time\":%ld,\"end\":", ended ? j_num(ended, "time", 0) : 0L);
            char *endj = NULL;
            if (ended)
            {
                sb ef = {0};
                sb_printf(&ef, "%s/.end.json", dir.p);
                endj = read_small_file(ef.p);
                sb_free(&ef);
            }
            if (endj)
            {
                sb text = {0}, species = {0}, job = {0}, god = {0};
                j_get_string(endj, "text", &text);
                j_get_string(endj, "species", &species);
                j_get_string(endj, "job", &job);
                j_get_string(endj, "god", &god);
                sb_add(out, "{\"text\":");
                sb_json(out, sb_str(&text));
                sb_add(out, ",\"species\":");
                sb_json(out, sb_str(&species));
                sb_add(out, ",\"job\":");
                sb_json(out, sb_str(&job));
                sb_add(out, ",\"god\":");
                sb_json(out, sb_str(&god));
                sb_printf(out, ",\"xl\":%ld,\"runes\":%ld,\"played\":%ld}",
                          j_num(endj, "xl", 0), j_num(endj, "runes", 0), j_num(endj, "played", 0));
                sb_free(&text); sb_free(&species); sb_free(&job); sb_free(&god);
                free(endj);
            }
            else
                sb_add(out, "null");
            sb_add(out, ",\"points\":[");
            for (size_t j = n; j-- > 0;)
            {
                sb cs = {0}, lp = {0};
                sb_printf(&cs, "%s/%s", dir.p, list[j]);
                label_path(cs.p, &lp);
                char *lab = read_small_file(lp.p);
                sb place = {0}, why = {0}, desc = {0}, warn = {0}, note = {0};
                if (lab)
                {
                    j_get_string(lab, "place", &place);
                    j_get_string(lab, "why", &why);
                    j_get_string(lab, "desc", &desc);
                    j_get_string(lab, "warn", &warn);
                    j_get_string(lab, "note", &note);
                }
                sb_add(out, "{\"file\":");
                sb_json(out, list[j]);
                sb_add(out, ",\"place\":");
                sb_json(out, sb_str(&place));
                sb_add(out, ",\"why\":");
                sb_json(out, sb_str(&why));
                sb_add(out, ",\"desc\":");
                sb_json(out, sb_str(&desc));
                sb_add(out, ",\"warn\":");
                sb_json(out, sb_str(&warn));
                sb_add(out, ",\"note\":");
                sb_json(out, sb_str(&note));
                sb pp = {0}, pin_note = {0};
                pin_path(cs.p, &pp);
                char *pin = read_small_file(pp.p);
                if (pin)
                    j_get_string(pin, "note", &pin_note);
                sb_printf(out, ",\"pinned\":%s,\"pin_note\":", pin ? "true" : "false");
                sb_json(out, sb_str(&pin_note));
                free(pin);
                sb_free(&pp);
                sb_free(&pin_note);
                sb_printf(out, ",\"xl\":%ld,\"turn\":%ld,\"time\":%ld,\"before\":%s}",
                          j_num(lab, "xl", 0), j_num(lab, "turn", 0), j_num(lab, "time", 0),
                          is_before_restore(list[j]) ? "true" : "false");
                if (j)
                    sb_addc(out, ',');
                free(lab);
                sb_free(&cs); sb_free(&lp); sb_free(&place); sb_free(&why); sb_free(&desc);
                sb_free(&warn); sb_free(&note);
                free(list[j]);
            }
            sb_add(out, "]}");
            free(ended);
            sb_free(&how);
        }
        free(list);
        sb_free(&dir); sb_free(&save); sb_free(&mark);
        free(names[i]);
    }
    free(names);
    sb_addc(out, ']');
    sb_free(&root);
}

static int copy_file(const char *from, const char *to)
{
    sb tmp = {0};
    sb_printf(&tmp, "%s.tmp", to);
    int ok = 0;
    FILE *in = fopen(from, "rb"), *out = in ? fopen(tmp.p, "wb") : NULL;
    if (in && out)
    {
        char buf[65536];
        size_t n;
        ok = 1;
        while ((n = fread(buf, 1, sizeof(buf), in)) > 0)
            if (fwrite(buf, 1, n, out) != n)
                ok = 0;
        if (ferror(in) || fflush(out) != 0)
            ok = 0;
        fsync(fileno(out));
    }
    if (in)
        fclose(in);
    if (out && fclose(out) != 0)
        ok = 0;
    if (!ok || rename(tmp.p, to) != 0)
    {
        unlink(tmp.p);
        ok = 0;
    }
    sb_free(&tmp);
    return ok;
}

/* the page's "sdc_pin" {name, file, pin, note}: pin a backup (never tidied
 * away; the note is the player's own words) or unpin it. NULL when done,
 * else the message for the main menu. */
static char *pin_backup(sdc_server *s, const char *name, const char *file, int pin,
                        const char *note)
{
    size_t fl = file ? strlen(file) : 0;
    if (!name || !good_name(name) || fl < 4 || fl > 200 || strchr(file, '/')
        || file[0] == '.' || strcmp(file + fl - 3, ".cs"))
        return xstrdup("That backup wasn't found.");
    sb src = {0}, pp = {0};
    backup_path(s, &src, name, file);
    pin_path(src.p, &pp);
    char *msg = NULL;
    struct stat st;
    if (stat(src.p, &st) != 0)
        msg = xstrdup("That backup wasn't found.");
    else if (!pin)
        unlink(pp.p);
    else
    {
        sb j = {0}, tmp = {0};
        sb_add(&j, "{\"note\":");
        sb_json(&j, note && strlen(note) <= 200 ? note : "");
        sb_add(&j, "}\n");
        sb_printf(&tmp, "%s.tmp", pp.p);
        FILE *f = fopen(tmp.p, "w");
        if (!f || fputs(j.p, f) < 0 || fclose(f) != 0 || rename(tmp.p, pp.p) != 0)
        {
            unlink(tmp.p);
            msg = xstrdup("Couldn't pin that backup.");
        }
        sb_free(&j);
        sb_free(&tmp);
    }
    sb_free(&src);
    sb_free(&pp);
    return msg;
}

/* the page's "sdc_restore" {name, file}: put a backup back as the
 * character's save. Refused while a game runs or if this build can't load
 * the copy; the save it replaces is kept as "... before restore". Returns
 * the message for the main menu. */
static char *restore_backup(sdc_server *s, const char *name, const char *file)
{
    size_t fl = file ? strlen(file) : 0;
    if (!name || !good_name(name) || fl < 4 || fl > 200 || strchr(file, '/')
        || file[0] == '.' || strcmp(file + fl - 3, ".cs"))
        return xstrdup("That backup wasn't found.");
    pthread_mutex_lock(&s->gate);
    int running = s->game_pid > 0;
    pthread_mutex_unlock(&s->gate);
    if (running)
        return xstrdup("Leave the game before restoring a backup.");

    sb src = {0}, save = {0}, saves = {0}, type = {0}, desc = {0};
    backup_path(s, &src, name, file);
    sb_printf(&saves, "%s/saves", s->work_dir);
    sb_printf(&save, "%s/%s.cs", saves.p, name);
    char *msg = NULL;
    int loadable = 0;
    struct stat st;
    if (stat(src.p, &st) != 0)
        msg = xstrdup("That backup wasn't found.");
    else if (!read_save_info(s, src.p, &type, &desc, &loadable) || !loadable)
        msg = xstrdup("This version of the game can't load that backup.");
    else
    {
        /* keep the save being replaced, unless crawl marked it as adding
         * nothing to the backups (quit straight after loading, e.g. after
         * restoring the wrong backup) */
        sb marker = {0};
        backup_path(s, &marker, name, ".backed-up");
        int nothing_new = stat(marker.p, &st) == 0;
        if (!nothing_new && stat(save.p, &st) == 0)
        {
            sb ct = {0}, cd = {0}, br = {0}, bl = {0};
            int cl = 0;
            read_save_info(s, save.p, &ct, &cd, &cl);
            time_t now = time(NULL);
            struct tm tm;
            localtime_r(&now, &tm);
            char stamp[32];
            strftime(stamp, sizeof(stamp), "%Y-%m-%d %H-%M-%S", &tm);
            sb_printf(&br, "%s/Backups/%s/%s before restore.cs", s->work_dir, name, stamp);
            label_path(br.p, &bl);
            if (copy_file(save.p, br.p))
            {
                FILE *f = fopen(bl.p, "w");
                if (f)
                {
                    sb j = {0};
                    sb_add(&j, "{\"why\":\"before restore\",\"desc\":");
                    sb_json(&j, sb_str(&cd));
                    sb_printf(&j, ",\"time\":%ld}\n", (long)now);
                    fputs(j.p, f);
                    fclose(f);
                    sb_free(&j);
                }
            }
            else
                msg = xstrdup("Couldn't keep a copy of the current save, so nothing was restored.");
            sb_free(&ct); sb_free(&cd); sb_free(&br); sb_free(&bl);
        }
        if (!msg)
        {
            mkdirs(saves.p);
            if (copy_file(src.p, save.p))
            {
                /* the save is now a backup's copy: nothing to keep if it's
                 * replaced again before being played */
                FILE *mf = fopen(marker.p, "w");
                if (mf)
                    fclose(mf);
                /* "Restored Grimble to D:4, XL6." from the copy's label */
                sb m = {0}, lp = {0}, place = {0};
                label_path(src.p, &lp);
                char *lab = read_small_file(lp.p);
                if (is_before_restore(file))
                    sb_printf(&m, "Restored %s to the save from before an earlier restore.", name);
                else if (lab && j_get_string(lab, "place", &place) && place.len)
                    sb_printf(&m, "Restored %s to %s, XL%ld.", name, place.p, j_num(lab, "xl", 0));
                else
                    sb_printf(&m, "Restored %s.", name);
                free(lab);
                sb_free(&lp);
                sb_free(&place);
                msg = m.p;
                plog(s, "server", "restored %s from %s", name, file);
            }
            else
                msg = xstrdup("Couldn't copy the backup into the saves folder.");
        }
        sb_free(&marker);
    }
    sb_free(&src); sb_free(&save); sb_free(&saves); sb_free(&type); sb_free(&desc);
    return msg;
}

static void send_lobby(sdc_server *s, const char *error)
{
    char *banner = Q("<div class=\"sdc-banner\"><img class=\"sdc-banner-title\""
                     " src=\"/static/sdc_title.png\""
                     " alt=\"Super Dungeon Crawl: Stone Soup\"></div>");
    send_msg(s, "html", "id", "\"banner\"", "content", banner, NULL);
    free(banner);

    sb data = {0};
    sb_add(&data, "{\"user\":\"player\",\"local\":true,\"chars\":");
    saved_characters(s, &data);
    sb_add(&data, ",\"modes\":[");
    for (size_t i = 0; i < NMODES; i++)
    {
        if (i)
            sb_addc(&data, ',');
        sb_add(&data, "{\"game\":");
        sb_json(&data, modes[i].id);
        sb_add(&data, ",\"mode\":");
        sb_json(&data, modes[i].id);
        sb_add(&data, ",\"label\":");
        sb_json(&data, modes[i].label);
        sb_add(&data, ",\"rc\":false}");
    }
    sb_addc(&data, ']');
    sb_add(&data, ",\"backups\":");
    backups_list(s, &data);
    if (s->version)
    {
        sb_add(&data, ",\"version\":");
        sb_json(&data, s->version);
    }
    if (error && !strncmp(error, "notice:", 7))
    {
        sb_add(&data, ",\"notice\":");
        sb_json(&data, error + 7);
    }
    else if (error)
    {
        sb_add(&data, ",\"error\":");
        sb_json(&data, error);
    }
    sb_addc(&data, '}');

    sb html = {0};
    sb_add(&html, "<div id=\"sdc-lobby-data\" hidden data-lobby=\"");
    sb_html(&html, data.p);
    sb_add(&html, "\"></div>");
    char *content = Q(html.p);
    send_msg(s, "set_game_links", "content", content, NULL);
    free(content);
    sb_free(&html);
    sb_free(&data);
}

typedef struct
{
    sdc_server *s;
    char *error;
} lobby_job;

static void *lobby_thread(void *arg)
{
    lobby_job *j = arg;
    send_lobby(j->s, j->error);
    free(j->error);
    free(j);
    return NULL;
}

/* the lobby off the caller's thread (crawl -save-json can be slow) */
static void send_lobby_async(sdc_server *s, const char *error)
{
    lobby_job *j = calloc(1, sizeof(*j));
    j->s = s;
    j->error = error ? xstrdup(error) : NULL;
    start_thread(lobby_thread, j);
}

/* ---- the game ---- */

static void to_host(sdc_server *s, const char *line, size_t len)
{
    pthread_mutex_lock(&s->gate);
    if (s->game_in >= 0
        && (write_all(s->game_in, line, len) < 0 || write_all(s->game_in, "\n", 1) < 0))
        dlog(s, "crawlhost stdin: %s", strerror(errno));
    pthread_mutex_unlock(&s->gate);
}

static void send_client(sdc_server *s)
{
    sb path = {0}, html = {0};
    sb_printf(&path, "%s/game.html", s->web_dir);
    FILE *f = fopen(path.p, "rb");
    if (f)
    {
        char buf[8192];
        size_t n;
        while ((n = fread(buf, 1, sizeof(buf), f)) > 0)
            sb_addn(&html, buf, n);
        fclose(f);
        char *content = Q(sb_str(&html));
        send_msg(s, "game_client", "version", "\"local\"", "content", content, NULL);
        free(content);
    }
    else
        send_msg(s, "game_ended", "reason", "\"error\"", "message",
                 "\"game.html missing\"", NULL);
    sb_free(&path);
    sb_free(&html);
}

static void special(sdc_server *s, const char *json)
{
    sb m = {0}, t = {0};
    if (j_get_string(json, "msg", &m) && strcmp(m.p, "exit_reason") == 0)
    {
        const char *v = j_find(json, "type");
        if (v)
        {
            j_string(v, &t);
            pthread_mutex_lock(&s->gate);
            free(s->exit_reason);
            s->exit_reason = xstrdup(t.len ? t.p : "unknown");
            pthread_mutex_unlock(&s->gate);
        }
    }
    /* client_path (sent at start instead), flush_messages, dump, milestone:
     * nothing to do with one player */
    sb_free(&m);
    sb_free(&t);
}

typedef struct
{
    sdc_server *s;
    pid_t pid;
    int out;
} pump_job;

/* crawl's messages to the page until it exits, then back to the lobby */
static void *pump_thread(void *arg)
{
    pump_job *j = arg;
    sdc_server *s = j->s;
    FILE *f = fdopen(j->out, "r");
    char *line = NULL;
    size_t cap = 0;
    ssize_t n;
    while (f && (n = getline(&line, &cap, f)) > 0)
    {
        while (n > 0 && (line[n - 1] == '\n' || line[n - 1] == '\r'))
            line[--n] = 0;
        dlog(s, "crawl> %.120s", line);
        if (line[0] == 'X' && line[1] == ' ')
            break;
        if (line[0] == '*')
            special(s, line + 1);
        else if (*j_ws(line))
        {
            /* the stat sheet's two messages (see plog) */
            if (!strncmp(j_ws(line), "{\"msg\":\"sdc_item\"", 17))
            {
                const char *g = j_find(line, "gen");
                sb kd = {0};
                j_get_string(line, "kind", &kd);
                if (!kd.p || strcmp(kd.p, "none"))   /* not for items without a sheet */
                    plog(s, "game", "item data, popup %ld (%s)",
                         g ? strtol(g, NULL, 10) : -1L, kd.p ? kd.p : "?");
                sb_free(&kd);
            }
            else if (strstr(line, "\"describe-item\""))
            {
                /* crawl writes "msg" last in a ui-push */
                sb ty = {0}, mt = {0};
                if (j_get_string(line, "msg", &mt) && mt.p && !strcmp(mt.p, "ui-push")
                    && j_get_string(line, "type", &ty) && ty.p
                    && !strcmp(ty.p, "describe-item"))
                {
                    const char *g = j_find(line, "generation_id");
                    plog(s, "game", "description popup %ld",
                         g ? strtol(g, NULL, 10) : -1L);
                }
                sb_free(&ty);
                sb_free(&mt);
            }
            send_text(s, line);
        }
    }
    free(line);
    if (f) fclose(f); else close(j->out);

    int status;
    while (waitpid(j->pid, &status, 0) < 0 && errno == EINTR)
        ;
    pthread_mutex_lock(&s->gate);
    if (s->game_pid == j->pid)
    {
        s->game_pid = -1;
        if (s->game_in >= 0)
            close(s->game_in);
        s->game_in = -1;
    }
    char *reason = Q(s->exit_reason ? s->exit_reason : "unknown");
    char *played = s->last_played ? xstrdup(s->last_played) : NULL;
    char *how = s->exit_reason ? xstrdup(s->exit_reason) : NULL;
    int stopping = s->stopping;
    pthread_cond_broadcast(&s->game_cond);
    pthread_mutex_unlock(&s->gate);
    backups_game_ended(s, played, how);
    drop_orphan_portrait(s, played);
    free(played);
    free(how);

    /* quitting: no lobby, whose save descriptions run crawl again and would
     * outlive the app */
    if (!stopping)
    {
        send_msg(s, "game_ended", "reason", reason, NULL);
        send_msg(s, "go_lobby", NULL);
        send_lobby(s, NULL);
    }
    free(reason);
    free(j);
    return NULL;
}

static void play(sdc_server *s, const char *game_id)
{
    pthread_mutex_lock(&s->gate);
    if (game_id && strcmp(game_id, "local") == 0)
        game_id = s->last_played; /* the old "#play-local": the last game */
    if (s->game_pid > 0)
    {
        /* page reloaded mid-game: resend the client, then have crawl resend
         * everything as it does for a new spectator */
        pthread_mutex_unlock(&s->gate);
        send_msg(s, "game_started", NULL);
        send_client(s);
        static const char joined[] = "S{\"msg\":\"spectator_joined\"}";
        to_host(s, joined, sizeof(joined) - 1);
        return;
    }

    /* "<mode>~<name>" or a bare mode (the character "player") */
    char mode[64] = "", name[64] = "player";
    int m = -1;
    if (game_id)
    {
        const char *sep = strchr(game_id, '~');
        size_t ml = sep ? (size_t)(sep - game_id) : strlen(game_id);
        if (ml < sizeof(mode))
        {
            memcpy(mode, game_id, ml);
            mode[ml] = 0;
            m = find_mode(mode);
        }
        if (sep)
        {
            if (strlen(sep + 1) < sizeof(name))
                strcpy(name, sep + 1);
            else
                name[0] = 0;
        }
    }
    if (m < 0 || !good_name(name))
    {
        int named = game_id != NULL;
        pthread_mutex_unlock(&s->gate);
        send_msg(s, "go_lobby", NULL);
        send_lobby_async(s, named ? "Character names are 1-20 letters, digits, - or _." : NULL);
        return;
    }
    free(s->last_played);
    sb lp = {0};
    sb_printf(&lp, "%s~%s", mode, name);
    s->last_played = lp.p;
    free(s->exit_reason);
    s->exit_reason = NULL;

    /* the client first: the page queues game messages only once it has it */
    send_msg(s, "game_started", NULL);
    send_client(s);

    sb dir = {0}, rc = {0}, macro = {0}, morgue = {0};
    dir_arg(s, &dir);
    sb_printf(&rc, "%s/rcs/player.rc", s->work_dir);
    sb_printf(&macro, "%s/rcs/player.macro", s->work_dir);
    sb_printf(&morgue, "%s/morgue", s->work_dir);
    mkdirs(macro.p);
    mkdirs(morgue.p);

    char *argv[20];
    int n = 0;
    argv[n++] = s->host_exe;   /* crawlhost <workdir> <crawl> [crawl args...] */
    argv[n++] = s->work_dir;
    argv[n++] = s->crawl_exe;
    argv[n++] = "-dir";
    argv[n++] = dir.p;
    argv[n++] = "-name";
    argv[n++] = name;
    if (modes[m].opt)
        argv[n++] = (char *)modes[m].opt;
    if (access(rc.p, F_OK) == 0)
    {
        argv[n++] = "-rc";
        argv[n++] = rc.p;
    }
    argv[n++] = "-macro";
    argv[n++] = macro.p;
    argv[n++] = "-morgue";
    argv[n++] = morgue.p;
    argv[n] = NULL;

    int in, out;
    pid_t pid = run(s, argv, &in, &out);
    if (pid < 0)
    {
        sb msg = {0};
        sb_printf(&msg, "Couldn't start crawl: %s", strerror(errno));
        char *qm = Q(msg.p);
        send_msg(s, "game_ended", "reason", "\"error\"", "message", qm, NULL);
        free(qm);
        sb_free(&msg);
    }
    else
    {
        s->game_pid = pid;
        s->game_in = in;
        pump_job *j = calloc(1, sizeof(*j));
        j->s = s;
        j->pid = pid;
        j->out = out;
        start_thread(pump_thread, j);
    }
    pthread_mutex_unlock(&s->gate);
    sb_free(&dir);
    sb_free(&rc);
    sb_free(&macro);
    sb_free(&morgue);
}

static void go_lobby(sdc_server *s)
{
    pthread_mutex_lock(&s->gate);
    if (s->game_pid > 0)
    {
        /* like webtiles: leaving the game saves it; the lobby follows once
         * crawl has exited (pump_thread) */
        dlog(s, "closing crawl's input: the page asked for the lobby");
        if (s->game_in >= 0)
            close(s->game_in);
        s->game_in = -1;
        pthread_mutex_unlock(&s->gate);
        return;
    }
    pthread_mutex_unlock(&s->gate);
    send_msg(s, "go_lobby", NULL); /* the page shows the lobby on this */
    send_lobby_async(s, NULL);
}

static void client_message(sdc_server *s, const char *text)
{
    dlog(s, "page> %.120s", text);
    const char *p = j_ws(text);
    const char *end = *p == '{' ? j_skip(p, 0) : NULL;
    if (!end || *j_ws(end))
        return; /* not a JSON object */
    sb type = {0};
    if (!j_get_string(p, "msg", &type))
        return;
    const char *t = type.p;

    if (strcmp(t, "play") == 0)
    {
        sb id = {0};
        int has = j_get_string(p, "game_id", &id);
        wait_prepared(s);
        play(s, has ? id.p : NULL);
        sb_free(&id);
    }
    else if (strcmp(t, "go_lobby") == 0)
        go_lobby(s);
    else if (strcmp(t, "input") == 0)
    {
        /* like process_handler: "input" goes to crawl's terminal */
        sb data = {0};
        const char *codes = j_find(p, "data");
        if (codes && *codes == '[')
        {
            const char *q = j_ws(codes + 1);
            while (*q && *q != ']')
            {
                char *e;
                double v = strtod(q, &e);
                if (e != q && v == (double)(long)v && v >= 0 && v <= 0x10FFFF
                    && (v < 0xD800 || v > 0xDFFF))
                    sb_utf8(&data, (uint32_t)v);
                q = j_skip(q, 0);
                if (!q)
                    break;
                q = j_ws(q);
                if (*q == ',')
                    q = j_ws(q + 1);
            }
        }
        j_get_string(p, "text", &data);
        sb line = {0};
        sb_addc(&line, 'I');
        for (size_t i = 0; i < data.len; i++)
            sb_printf(&line, "%02x", (unsigned char)data.p[i]);
        to_host(s, line.p, line.len);
        sb_free(&line);
        sb_free(&data);
    }
    else if (!strcmp(t, "sdc_restore"))
    {
        sb name = {0}, file = {0};
        j_get_string(p, "name", &name);
        j_get_string(p, "file", &file);
        char *msg = restore_backup(s, name.p, file.p);
        sb note = {0};
        sb_printf(&note, "%s%s", !strncmp(msg, "Restored ", 9) ? "notice:" : "", msg);
        send_lobby_async(s, note.p);
        sb_free(&note);
        free(msg);
        sb_free(&name);
        sb_free(&file);
    }
    else if (!strcmp(t, "sdc_pin"))
    {
        sb name = {0}, file = {0}, note = {0};
        j_get_string(p, "name", &name);
        j_get_string(p, "file", &file);
        j_get_string(p, "note", &note);
        const char *pv = j_find(p, "pin");
        int pin = pv && !strncmp(pv, "true", 4);
        char *msg = pin_backup(s, name.p, file.p, pin, sb_str(&note));
        send_lobby_async(s, msg);
        free(msg);
        sb_free(&name);
        sb_free(&file);
        sb_free(&note);
    }
    else if (!strcmp(t, "sdc_portrait"))
    {
        sb png = {0};
        if (j_get_string(p, "png", &png) && png.p)
            save_portrait(s, png.p, png.len);
        sb_free(&png);
    }
    else if (!strcmp(t, "sdc_log"))
    {
        sb txt = {0};
        if (j_get_string(p, "text", &txt) && txt.p)
            plog(s, "page", "%s", txt.p);
        sb_free(&txt);
    }
    else if (!strcmp(t, "pong") || !strcmp(t, "login") || !strcmp(t, "token_login")
             || !strcmp(t, "set_login_cookie") || !strcmp(t, "forget_login_cookie")
             || !strcmp(t, "chat_msg") || !strcmp(t, "watch"))
        ; /* server/lobby messages with nothing to do here */
    else
    {
        sb line = {0};
        sb_addc(&line, 'S');
        /* one message per line to crawlhost: newlines are JSON whitespace */
        for (const char *c = text; *c; c++)
            sb_addc(&line, *c == '\n' || *c == '\r' ? ' ' : *c);
        to_host(s, line.p, line.len);
        sb_free(&line);
    }
    sb_free(&type);
}

void sdc_server_save_and_stop(sdc_server *s)
{
    pthread_mutex_lock(&s->gate);
    if (s->game_in >= 0)
        dlog(s, "closing crawl's input: the app is quitting");
    if (s->game_in >= 0)
        close(s->game_in);
    s->game_in = -1;
    pthread_mutex_unlock(&s->gate);
}

int sdc_server_wait_game_end(sdc_server *s, int ms)
{
    struct timeval now;
    gettimeofday(&now, NULL);
    struct timespec until;
    until.tv_sec = now.tv_sec + ms / 1000;
    until.tv_nsec = now.tv_usec * 1000L + (ms % 1000) * 1000000L;
    if (until.tv_nsec >= 1000000000L)
    {
        until.tv_sec++;
        until.tv_nsec -= 1000000000L;
    }
    pthread_mutex_lock(&s->gate);
    int r = 0;
    while (s->game_pid > 0 && r != ETIMEDOUT)
        r = pthread_cond_timedwait(&s->game_cond, &s->gate, &until);
    int done = s->game_pid <= 0;
    pthread_mutex_unlock(&s->gate);
    return done;
}

void sdc_server_shutdown(sdc_server *s)
{
    pthread_mutex_lock(&s->gate);
    s->stopping = 1;
    pthread_mutex_unlock(&s->gate);
    sdc_server_save_and_stop(s);
    sdc_server_wait_game_end(s, 10000);
    if (s->listen_fd >= 0)
    {
        shutdown(s->listen_fd, SHUT_RDWR);
        close(s->listen_fd);
        s->listen_fd = -1;
    }
}

/* ---- HTTP ---- */

typedef struct
{
    int fd;
    size_t pos, len;
    char buf[16384];
} reader;

static int rd_byte(reader *r)
{
    if (r->pos == r->len)
    {
        ssize_t n;
        do
            n = recv(r->fd, r->buf, sizeof(r->buf), 0);
        while (n < 0 && errno == EINTR);
        if (n <= 0)
            return -1;
        r->pos = 0;
        r->len = (size_t)n;
    }
    return (unsigned char)r->buf[r->pos++];
}

static int rd_exact(reader *r, void *dst, size_t n)
{
    unsigned char *d = dst;
    for (size_t i = 0; i < n; i++)
    {
        int c = rd_byte(r);
        if (c < 0)
            return -1;
        d[i] = (unsigned char)c;
    }
    return 0;
}

/* one line without its CRLF; -1 on EOF or an overlong line */
static int rd_line(reader *r, sb *out)
{
    out->len = 0;
    sb_addn(out, "", 0);
    for (;;)
    {
        int c = rd_byte(r);
        if (c < 0)
            return out->len ? 0 : -1;
        if (c == '\n')
        {
            if (out->len && out->p[out->len - 1] == '\r')
                out->p[--out->len] = 0;
            return 0;
        }
        sb_addc(out, (char)c);
        if (out->len > MAX_LINE)
            return -1;
    }
}

typedef struct
{
    char *host, *upgrade, *origin, *connection, *ws_key, *ws_proto;
} headers;

static void headers_free(headers *h)
{
    free(h->host); free(h->upgrade); free(h->origin);
    free(h->connection); free(h->ws_key); free(h->ws_proto);
    memset(h, 0, sizeof(*h));
}

static void trim(char **start)
{
    char *p = *start;
    while (*p == ' ' || *p == '\t')
        p++;
    char *e = p + strlen(p);
    while (e > p && (e[-1] == ' ' || e[-1] == '\t'))
        *--e = 0;
    *start = p;
}

static int token_ok(sdc_server *s, const char *query)
{
    if (!query)
        return 0;
    size_t tl = strlen(s->token);
    const char *p = query;
    while (*p)
    {
        const char *amp = strchr(p, '&');
        size_t len = amp ? (size_t)(amp - p) : strlen(p);
        if (len == tl + 2 && p[0] == 'k' && p[1] == '=')
        {
            unsigned diff = 0; /* constant time */
            for (size_t i = 0; i < tl; i++)
                diff |= (unsigned char)p[2 + i] ^ (unsigned char)s->token[i];
            if (diff == 0)
                return 1;
        }
        if (!amp)
            break;
        p = amp + 1;
    }
    return 0;
}

/* Host must name this server by its loopback address (DNS rebinding) */
static int host_ok(sdc_server *s, const char *host)
{
    char a[64], b[64];
    snprintf(a, sizeof(a), "127.0.0.1:%d", s->port);
    snprintf(b, sizeof(b), "localhost:%d", s->port);
    return host && (strcmp(host, a) == 0 || strcmp(host, b) == 0);
}

/* browsers send Origin on WebSocket upgrades: only our own page */
static int origin_ok(sdc_server *s, const char *origin)
{
    char a[64], b[64];
    snprintf(a, sizeof(a), "http://127.0.0.1:%d", s->port);
    snprintf(b, sizeof(b), "http://localhost:%d", s->port);
    return origin && (strcmp(origin, a) == 0 || strcmp(origin, b) == 0);
}

static void forbidden(int fd)
{
    static const char r[] = "HTTP/1.1 403 Forbidden\r\nContent-Type: text/plain\r\n"
                            "Content-Length: 9\r\nConnection: close\r\n\r\nforbidden";
    write_all(fd, r, sizeof(r) - 1);
}

/* the web dir file for a URL path, or NULL */
static char *asset_path(const char *path)
{
    if (strcmp(path, "/") == 0 || strcmp(path, "/index.html") == 0)
        return xstrdup("index.html");
    if (strncmp(path, "/static/", 8) == 0)
    {
        sb b = {0};
        sb_printf(&b, "static/%s", path + 8);
        return b.p;
    }
    if (strncmp(path, "/gamedata/", 10) == 0)
    {
        /* /gamedata/<version>/<file>: only the bundled version exists */
        const char *slash = strchr(path + 10, '/');
        if (slash)
        {
            sb b = {0};
            sb_printf(&b, "gamedata/%s", slash + 1);
            return b.p;
        }
    }
    return NULL;
}

static const char *content_type(const char *asset)
{
    static const char *types[][2] = {
        { "html", "text/html; charset=utf-8" },
        { "js", "application/javascript; charset=utf-8" },
        { "css", "text/css; charset=utf-8" },
        { "json", "application/json" },
        { "png", "image/png" },
        { "gif", "image/gif" },
        { "jpg", "image/jpeg" },
        { "svg", "image/svg+xml" },
        { "ico", "image/x-icon" },
        { "ttf", "font/ttf" },
        { "woff", "font/woff" },
        { "woff2", "font/woff2" },
        { "txt", "text/plain; charset=utf-8" },
    };
    const char *dot = strrchr(asset, '.');
    if (dot)
        for (size_t i = 0; i < sizeof(types) / sizeof(types[0]); i++)
            if (strcasecmp(dot + 1, types[i][0]) == 0)
                return types[i][1];
    return "application/octet-stream";
}

static void serve_file(sdc_server *s, int fd, const char *path)
{
    char *asset = asset_path(path);
    sb body = {0};
    int found = 0;
    if (asset && !strstr(asset, "..") && !strchr(asset, '\\') && !strstr(asset, "//")
        && !strchr(asset, '%'))
    {
        sb file = {0};
        sb_printf(&file, "%s/%s", s->web_dir, asset);
        struct stat st;
        FILE *f = stat(file.p, &st) == 0 && S_ISREG(st.st_mode) ? fopen(file.p, "rb") : NULL;
        if (f)
        {
            char buf[16384];
            size_t n;
            while ((n = fread(buf, 1, sizeof(buf), f)) > 0)
                sb_addn(&body, buf, n);
            fclose(f);
            found = 1;
        }
        sb_free(&file);
    }
    if (!found)
    {
        static const char r[] = "HTTP/1.1 404 Not Found\r\nContent-Type: text/plain\r\n"
                                "Content-Length: 9\r\n\r\nnot found";
        write_all(fd, r, sizeof(r) - 1);
        free(asset);
        return;
    }
    if (strcmp(asset, "index.html") == 0)
    {
        sb sock = {0}, html = {0};
        sb_printf(&sock, "ws://127.0.0.1:%d/socket?k=%s", s->port, s->token);
        const char *p = sb_str(&body), *at;
        while ((at = strstr(p, "@SOCKET_SERVER@")))
        {
            sb_addn(&html, p, (size_t)(at - p));
            sb_add(&html, sock.p);
            p = at + 15;
        }
        sb_add(&html, p);
        sb_free(&body);
        body = html;
        sb_free(&sock);
    }
    sb head = {0};
    sb_printf(&head, "HTTP/1.1 200 OK\r\nContent-Type: %s\r\nContent-Length: %zu\r\n"
                     "Cache-Control: no-store\r\n\r\n", content_type(asset), body.len);
    if (write_all(fd, head.p, head.len) == 0 && body.len)
        write_all(fd, body.p, body.len);
    sb_free(&head);
    sb_free(&body);
    free(asset);
}

/* ---- WebSocket input ---- */

static void ws_session(sdc_server *s, reader *r, headers *h)
{
    sb key = {0}, accept = {0}, resp = {0};
    sb_add(&key, h->ws_key);
    sb_add(&key, "258EAFA5-E914-47DA-95CA-C5AB0DC85B11");
    unsigned char digest[20];
    sha1(key.p, key.len, digest);
    base64(digest, 20, &accept);
    char *proto = NULL;
    if (h->ws_proto)
    {
        proto = xstrdup(h->ws_proto);
        char *comma = strchr(proto, ',');
        if (comma)
            *comma = 0;
        char *t = proto;
        trim(&t);
        memmove(proto, t, strlen(t) + 1);
    }
    sb_printf(&resp, "HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\n"
                     "Connection: Upgrade\r\nSec-WebSocket-Accept: %s\r\n", accept.p);
    if (proto && *proto)
        sb_printf(&resp, "Sec-WebSocket-Protocol: %s\r\n", proto);
    sb_add(&resp, "\r\n");
    free(proto);
    int ok = write_all(r->fd, resp.p, resp.len) == 0;
    sb_free(&key);
    sb_free(&accept);
    sb_free(&resp);

    if (ok)
    {
        /* a reload replaces the page */
        pthread_mutex_lock(&s->ws_lock);
        if (s->ws_fd >= 0)
            shutdown(s->ws_fd, SHUT_RDWR);
        s->ws_fd = r->fd;
        pthread_mutex_unlock(&s->ws_lock);
    }

    sb msg = {0};
    int in_msg = 0;
    while (ok)
    {
        unsigned char hd[2], mask[4], ext[8];
        if (rd_exact(r, hd, 2) < 0)
            break;
        int fin = hd[0] & 0x80, op = hd[0] & 0x0F;
        uint64_t len = hd[1] & 0x7F;
        if (!(hd[1] & 0x80))
            break; /* clients must mask */
        if (len == 126)
        {
            if (rd_exact(r, ext, 2) < 0)
                break;
            len = (uint64_t)ext[0] << 8 | ext[1];
        }
        else if (len == 127)
        {
            if (rd_exact(r, ext, 8) < 0)
                break;
            len = 0;
            for (int i = 0; i < 8; i++)
                len = len << 8 | ext[i];
        }
        if (rd_exact(r, mask, 4) < 0)
            break;
        if (op >= 8)
        {
            /* control frame: close, ping, pong */
            unsigned char payload[125];
            if (len > 125 || !fin || rd_exact(r, payload, (size_t)len) < 0)
                break;
            for (size_t i = 0; i < len; i++)
                payload[i] ^= mask[i & 3];
            if (op == 9)
            {
                pthread_mutex_lock(&s->send_lock);
                ws_frame(r->fd, 10, (char *)payload, (size_t)len);
                pthread_mutex_unlock(&s->send_lock);
            }
            else if (op == 8)
            {
                pthread_mutex_lock(&s->send_lock);
                ws_frame(r->fd, 8, (char *)payload, len >= 2 ? 2 : 0);
                pthread_mutex_unlock(&s->send_lock);
                break;
            }
            continue;
        }
        if (op == 1 || op == 2)
        {
            msg.len = 0;
            in_msg = 1;
        }
        else if (op != 0 || !in_msg)
            break; /* protocol error */
        if (len > MAX_MESSAGE || msg.len + len > MAX_MESSAGE)
            break; /* oversized: drop the connection */
        size_t start = msg.len;
        sb_grow(&msg, (size_t)len);
        if (rd_exact(r, msg.p + start, (size_t)len) < 0)
            break;
        for (size_t i = 0; i < len; i++)
            msg.p[start + i] ^= mask[i & 3];
        msg.len += (size_t)len;
        msg.p[msg.len] = 0;
        if (fin)
        {
            in_msg = 0;
            if (strlen(msg.p) == msg.len) /* no NULs inside */
                client_message(s, msg.p);
            msg.len = 0;
        }
    }
    sb_free(&msg);

    pthread_mutex_lock(&s->ws_lock);
    if (s->ws_fd == r->fd)
        s->ws_fd = -1;
    pthread_mutex_unlock(&s->ws_lock);
    /* close only once no frame is being written to it */
    pthread_mutex_lock(&s->send_lock);
    close(r->fd);
    pthread_mutex_unlock(&s->send_lock);
}

typedef struct
{
    sdc_server *s;
    int fd;
} conn_job;

static void *serve_thread(void *arg)
{
    conn_job *j = arg;
    sdc_server *s = j->s;
    reader *r = calloc(1, sizeof(*r));
    r->fd = j->fd;
    free(j);
    sb line = {0};
    int consumed = 0;

    for (;;)
    {
        if (rd_line(r, &line) < 0 || line.len == 0)
            break;
        char *request = xstrdup(line.p);
        headers h = {0};
        int bad = 0, count = 0;
        for (;;)
        {
            if (rd_line(r, &line) < 0 || ++count > 200)
            {
                bad = 1;
                break;
            }
            if (line.len == 0)
                break;
            char *colon = strchr(line.p, ':');
            if (!colon || colon == line.p)
                continue;
            *colon = 0;
            for (char *c = line.p; *c; c++)
                *c = (char)tolower((unsigned char)*c);
            char *name = line.p, *value = colon + 1;
            trim(&name);
            trim(&value);
            char **slot = !strcmp(name, "host") ? &h.host
                        : !strcmp(name, "upgrade") ? &h.upgrade
                        : !strcmp(name, "origin") ? &h.origin
                        : !strcmp(name, "connection") ? &h.connection
                        : !strcmp(name, "sec-websocket-key") ? &h.ws_key
                        : !strcmp(name, "sec-websocket-protocol") ? &h.ws_proto
                        : NULL;
            if (slot)
            {
                free(*slot);
                *slot = xstrdup(value);
            }
        }

        /* "GET /path?query HTTP/1.1" */
        char *sp1 = bad ? NULL : strchr(request, ' ');
        char *path = sp1 ? sp1 + 1 : NULL;
        char *sp2 = path ? strchr(path, ' ') : NULL;
        if (sp2)
            *sp2 = 0;
        char *query = path ? strchr(path, '?') : NULL;
        if (query)
            *query++ = 0;
        int done = 1;
        if (!path || !*path)
            ;
        else if (!host_ok(s, h.host))
            forbidden(r->fd);
        else if (h.upgrade && strcasecmp(h.upgrade, "websocket") == 0)
        {
            if (strcmp(path, "/socket") != 0 || !token_ok(s, query)
                || !origin_ok(s, h.origin) || !h.ws_key)
                forbidden(r->fd);
            else
            {
                ws_session(s, r, &h);
                consumed = 1;
            }
        }
        else
        {
            char *asset = asset_path(path);
            int index = asset && strcmp(asset, "index.html") == 0;
            free(asset);
            if (index && !token_ok(s, query))
                forbidden(r->fd);
            else
            {
                serve_file(s, r->fd, path);
                done = h.connection && strcasecmp(h.connection, "close") == 0;
            }
        }
        headers_free(&h);
        free(request);
        if (done)
            break;
    }
    if (!consumed)
        close(r->fd);
    sb_free(&line);
    free(r);
    return NULL;
}

static void *accept_thread(void *arg)
{
    sdc_server *s = arg;
    for (;;)
    {
        int fd = accept(s->listen_fd, NULL, NULL);
        if (fd < 0)
        {
            if (errno == EINTR || errno == ECONNABORTED)
                continue;
            return NULL; /* closed by shutdown */
        }
        cloexec(fd);
        int one = 1;
        setsockopt(fd, IPPROTO_TCP, TCP_NODELAY, &one, sizeof(one));
#ifdef SO_NOSIGPIPE
        setsockopt(fd, SOL_SOCKET, SO_NOSIGPIPE, &one, sizeof(one));
#endif
        struct timeval tv = { 30, 0 }; /* a stuck page can't hang a writer */
        setsockopt(fd, SOL_SOCKET, SO_SNDTIMEO, &tv, sizeof(tv));
        conn_job *j = calloc(1, sizeof(*j));
        j->s = s;
        j->fd = fd;
        start_thread(serve_thread, j);
    }
}

static int listen_on(int port)
{
    int fd = socket(AF_INET, SOCK_STREAM, 0);
    if (fd < 0)
        return -1;
    cloexec(fd);
    int one = 1;
    setsockopt(fd, SOL_SOCKET, SO_REUSEADDR, &one, sizeof(one));
    struct sockaddr_in a;
    memset(&a, 0, sizeof(a));
    a.sin_family = AF_INET;
    a.sin_addr.s_addr = htonl(INADDR_LOOPBACK);
    a.sin_port = htons((uint16_t)port);
    if (bind(fd, (struct sockaddr *)&a, sizeof(a)) < 0 || listen(fd, 64) < 0)
    {
        int e = errno;
        close(fd);
        errno = e;
        return -1;
    }
    return fd;
}

int sdc_server_start(sdc_server *s, int wanted)
{
    signal(SIGPIPE, SIG_IGN); /* a closed page or crawlhost is an error, not death */
    s->listen_fd = listen_on(wanted);
    if (s->listen_fd < 0 && wanted != 0)
        s->listen_fd = listen_on(0); /* wanted port taken: any free one */
    if (s->listen_fd < 0)
        return -1;
    struct sockaddr_in a;
    socklen_t al = sizeof(a);
    getsockname(s->listen_fd, (struct sockaddr *)&a, &al);
    s->port = ntohs(a.sin_port);
    start_thread(accept_thread, s);
    return s->port;
}
