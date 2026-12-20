/*
 * Super Dungeon Crawl for macOS: starts the bundled local server
 * (localserver.c), shows the game in a WKWebView window and, when that
 * window closes or the app quits, saves the game and exits.
 *
 *   Super Dungeon Crawl.app/Contents/MacOS/super-dungeon-crawl
 *       [--port N] [--dir PATH] [--browser] [--debug] [--play GAME]
 *
 * The bundle carries crawl and crawlhost next to this launcher in
 * Contents/MacOS, and the rest of the game in Contents/Resources/game:
 *   crawl/   dat/, docs/, settings/, rcs/ (starter files), VERSION
 *   web/     index.html, game.html, static/, gamedata/ (the client)
 *
 * The app bundle stays read-only (it is signed). The player's files live in
 * --dir, default ~/Library/Application Support/Super Dungeon Crawl:
 *   crawl/   crawl's -dir: saves/, morgue/, rcs/, plus links to the bundle's
 *            dat/, docs/ and settings/ (remade on every start, so moving or
 *            updating the app just works)
 * WebKit keeps the page's own settings (localStorage) under ~/Library/WebKit.
 *
 * --browser opens the game in the default browser instead of a window.
 * --debug prints the page URL and the server's messages to stderr.
 * --play opens straight into a game, as the page's #play-GAME does, e.g.
 * --play normal~Bob (Bob's save, or a new character); used by the tests.
 * SDC_DEVTOOLS=1 makes the page inspectable in Safari (Develop menu).
 */
#import <Cocoa/Cocoa.h>
#import <WebKit/WebKit.h>

#include <errno.h>
#include <string.h>
#include <unistd.h>

#include "localserver.h"

static NSString *const kTitle = @"Super Dungeon Crawl";
/* fixed, so the page's origin (and with it its settings) stays the same */
static const int kDefaultPort = 47268;

static void fail(NSString *msg)
{
    fprintf(stderr, "%s\n", msg.UTF8String);
    NSAlert *a = [[NSAlert alloc] init];
    a.alertStyle = NSAlertStyleCritical;
    a.messageText = kTitle;
    a.informativeText = msg;
    [NSApp activateIgnoringOtherApps:YES];
    [a runModal];
}

/* ---- the player's data directory ---- */

/* Make work/<name> a link to bundle/<name> (replacing an old link). */
static BOOL link_item(NSString *bundleDir, NSString *workDir, NSString *name, NSError **err)
{
    NSFileManager *fm = NSFileManager.defaultManager;
    NSString *target = [bundleDir stringByAppendingPathComponent:name];
    NSString *link = [workDir stringByAppendingPathComponent:name];
    NSDictionary *attrs = [fm attributesOfItemAtPath:link error:nil];
    if (attrs)
    {
        if ([attrs.fileType isEqualToString:NSFileTypeSymbolicLink])
        {
            NSString *cur = [fm destinationOfSymbolicLinkAtPath:link error:nil];
            if ([cur isEqualToString:target])
                return YES;
        }
        if (![fm removeItemAtPath:link error:err])
            return NO;
    }
    return [fm createSymbolicLinkAtPath:link withDestinationPath:target error:err];
}

/* Set up dataDir/crawl from the bundle's game files. */
static BOOL prepare_work_dir(NSString *gameDir, NSString *workDir, NSError **err)
{
    NSFileManager *fm = NSFileManager.defaultManager;
    NSString *bundleCrawl = [gameDir stringByAppendingPathComponent:@"crawl"];
    for (NSString *d in @[ @"", @"saves", @"rcs", @"morgue" ])
        if (![fm createDirectoryAtPath:[workDir stringByAppendingPathComponent:d]
           withIntermediateDirectories:YES attributes:nil error:err])
            return NO;

    for (NSString *name in @[ @"dat", @"docs", @"settings" ])
        if (!link_item(bundleCrawl, workDir, name, err))
            return NO;

    /* starter config files are only seeded, so the player's edits survive */
    NSString *rcs = [bundleCrawl stringByAppendingPathComponent:@"rcs"];
    for (NSString *f in [fm contentsOfDirectoryAtPath:rcs error:nil])
    {
        NSString *dst = [[workDir stringByAppendingPathComponent:@"rcs"]
            stringByAppendingPathComponent:f];
        if (![fm fileExistsAtPath:dst])
            [fm copyItemAtPath:[rcs stringByAppendingPathComponent:f] toPath:dst error:nil];
    }

    /* new game data (another crawl build): crawl's compiled caches go */
    NSString *version = [NSString stringWithContentsOfFile:
        [bundleCrawl stringByAppendingPathComponent:@"VERSION"]
        encoding:NSUTF8StringEncoding error:nil] ?: @"";
    NSString *stamp = [workDir stringByAppendingPathComponent:@".data-version"];
    NSString *had = [NSString stringWithContentsOfFile:stamp encoding:NSUTF8StringEncoding
                                                 error:nil];
    if (![had isEqualToString:version])
    {
        NSString *saves = [workDir stringByAppendingPathComponent:@"saves"];
        for (NSString *d in @[ @"des", @"db", @".prepared" ])
            [fm removeItemAtPath:[saves stringByAppendingPathComponent:d] error:nil];
        [version writeToFile:stamp atomically:YES encoding:NSUTF8StringEncoding error:nil];
    }
    return YES;
}

/* ---- the app ---- */

@interface AppDelegate : NSObject <NSApplicationDelegate, NSWindowDelegate,
                                   WKNavigationDelegate, WKUIDelegate>
@property(nonatomic) int port;
@property(nonatomic, copy) NSString *dataDir, *playId;
@property(nonatomic) BOOL useBrowser, debug;
@end

@implementation AppDelegate
{
    sdc_server *_server;
    NSWindow *_window;
    WKWebView *_view;
    NSURL *_url;
    BOOL _stopping;
}

- (void)buildMenu
{
    NSMenu *bar = [[NSMenu alloc] init];

    NSMenuItem *appItem = [bar addItemWithTitle:@"" action:nil keyEquivalent:@""];
    NSMenu *app = [[NSMenu alloc] init];
    [app addItemWithTitle:[@"About " stringByAppendingString:kTitle]
                   action:@selector(orderFrontStandardAboutPanel:) keyEquivalent:@""];
    [app addItem:NSMenuItem.separatorItem];
    [app addItemWithTitle:@"Open Saves Folder" action:@selector(openDataFolder:)
            keyEquivalent:@""];
    [app addItemWithTitle:@"Open Backups Folder" action:@selector(openBackupsFolder:)
            keyEquivalent:@""];
    [app addItem:NSMenuItem.separatorItem];
    [app addItemWithTitle:[@"Hide " stringByAppendingString:kTitle]
                   action:@selector(hide:) keyEquivalent:@"h"];
    NSMenuItem *others = [app addItemWithTitle:@"Hide Others"
                                        action:@selector(hideOtherApplications:)
                                 keyEquivalent:@"h"];
    others.keyEquivalentModifierMask = NSEventModifierFlagCommand | NSEventModifierFlagOption;
    [app addItemWithTitle:@"Show All" action:@selector(unhideAllApplications:) keyEquivalent:@""];
    [app addItem:NSMenuItem.separatorItem];
    [app addItemWithTitle:[@"Save and Quit " stringByAppendingString:kTitle]
                   action:@selector(terminate:) keyEquivalent:@"q"];
    appItem.submenu = app;

    /* text fields (character names, macros) need the standard edit commands */
    NSMenuItem *editItem = [bar addItemWithTitle:@"Edit" action:nil keyEquivalent:@""];
    NSMenu *edit = [[NSMenu alloc] initWithTitle:@"Edit"];
    [edit addItemWithTitle:@"Cut" action:@selector(cut:) keyEquivalent:@"x"];
    [edit addItemWithTitle:@"Copy" action:@selector(copy:) keyEquivalent:@"c"];
    [edit addItemWithTitle:@"Paste" action:@selector(paste:) keyEquivalent:@"v"];
    [edit addItemWithTitle:@"Select All" action:@selector(selectAll:) keyEquivalent:@"a"];
    editItem.submenu = edit;

    NSMenuItem *viewItem = [bar addItemWithTitle:@"View" action:nil keyEquivalent:@""];
    NSMenu *view = [[NSMenu alloc] initWithTitle:@"View"];
    [view addItemWithTitle:@"Reload" action:@selector(reloadPage:) keyEquivalent:@"r"];
    NSMenuItem *fs = [view addItemWithTitle:@"Enter Full Screen"
                                     action:@selector(toggleFullScreen:) keyEquivalent:@"f"];
    fs.keyEquivalentModifierMask = NSEventModifierFlagCommand | NSEventModifierFlagControl;
    viewItem.submenu = view;

    NSMenuItem *winItem = [bar addItemWithTitle:@"Window" action:nil keyEquivalent:@""];
    NSMenu *win = [[NSMenu alloc] initWithTitle:@"Window"];
    [win addItemWithTitle:@"Minimize" action:@selector(performMiniaturize:) keyEquivalent:@"m"];
    [win addItemWithTitle:@"Zoom" action:@selector(performZoom:) keyEquivalent:@""];
    [win addItem:NSMenuItem.separatorItem];
    [win addItemWithTitle:@"Close" action:@selector(performClose:) keyEquivalent:@"w"];
    winItem.submenu = win;
    NSApp.windowsMenu = win;

    NSApp.mainMenu = bar;
}

- (void)applicationDidFinishLaunching:(NSNotification *)note
{
    [self buildMenu];

    NSString *gameDir = [NSBundle.mainBundle.resourcePath
        stringByAppendingPathComponent:@"game"];
    NSString *bin = NSBundle.mainBundle.executablePath.stringByDeletingLastPathComponent;
    NSString *crawl = [bin stringByAppendingPathComponent:@"crawl"];
    NSString *host = [bin stringByAppendingPathComponent:@"crawlhost"];
    NSString *web = [gameDir stringByAppendingPathComponent:@"web"];
    NSString *work = [self.dataDir stringByAppendingPathComponent:@"crawl"];
    NSFileManager *fm = NSFileManager.defaultManager;
    if (![fm isExecutableFileAtPath:crawl] || ![fm isExecutableFileAtPath:host])
    {
        fail(@"The game files are missing from the app (Contents/MacOS/crawl).");
        exit(1);
    }
    NSError *err = nil;
    if (!prepare_work_dir(gameDir, work, &err))
    {
        fail([NSString stringWithFormat:@"Couldn't set up %@: %@", work,
                                        err.localizedDescription]);
        exit(1);
    }

    _server = sdc_server_new(web.fileSystemRepresentation, host.fileSystemRepresentation,
                             crawl.fileSystemRepresentation, work.fileSystemRepresentation);
    sdc_server_set_debug(_server, self.debug);
    /* the lobby's corner: "Super Dungeon Crawl for Mac 1.0.0 (build 20) ·
     * based on SDC 1.7.1 · Stone Soup 0.35.0" (the port's own version and
     * build number, then the releases it is built on) */
    NSDictionary *info = NSBundle.mainBundle.infoDictionary;
    NSString *label = [NSString stringWithFormat:@"Super Dungeon Crawl for Mac %@ (build %@)",
                       info[@"CFBundleShortVersionString"] ?: @"?",
                       info[@"CFBundleVersion"] ?: @"?"];
    NSString *baseVersion = info[@"SDCBaseVersion"];
    if (baseVersion.length)
        label = [label stringByAppendingFormat:@" \u00b7 based on SDC %@", baseVersion];
    NSString *crawlVersion = info[@"SDCStoneSoupVersion"];
    if (crawlVersion.length)
        label = [label stringByAppendingFormat:@" \u00b7 Stone Soup %@", crawlVersion];
    sdc_server_set_version(_server, label.UTF8String);
    int port = sdc_server_start(_server, self.port);
    if (port < 0)
    {
        fail([NSString stringWithFormat:@"Couldn't start the local server: %s",
                                        strerror(errno)]);
        exit(1);
    }
    sdc_server_prepare_data(_server);

    _url = [NSURL URLWithString:[NSString stringWithFormat:@"http://127.0.0.1:%d/?k=%s#lobby",
                                 port, sdc_server_token(_server)]];
    if (self.debug || self.useBrowser)
        fprintf(stderr, "%s\n", _url.absoluteString.UTF8String); /* the only way in */

    if (self.useBrowser)
    {
        [NSWorkspace.sharedWorkspace openURL:_url];
        return; /* quit from the menu or the Dock */
    }
    [self openWindow];
}

- (void)openWindow
{
    WKWebViewConfiguration *cfg = [[WKWebViewConfiguration alloc] init];
    /* persistent store: the page keeps its settings (localStorage) */
    cfg.websiteDataStore = WKWebsiteDataStore.defaultDataStore;
    cfg.preferences.javaScriptCanOpenWindowsAutomatically = NO;
    cfg.mediaTypesRequiringUserActionForPlayback = WKAudiovisualMediaTypeNone;

    NSRect frame = NSMakeRect(0, 0, 1280, 800);
    _window = [[NSWindow alloc]
        initWithContentRect:frame
                  styleMask:NSWindowStyleMaskTitled | NSWindowStyleMaskClosable
                          | NSWindowStyleMaskMiniaturizable | NSWindowStyleMaskResizable
                    backing:NSBackingStoreBuffered
                      defer:NO];
    _window.title = kTitle;
    _window.backgroundColor = NSColor.blackColor;
    _window.contentMinSize = NSMakeSize(640, 400);
    _window.collectionBehavior = NSWindowCollectionBehaviorFullScreenPrimary;
    _window.delegate = self;
    _window.releasedWhenClosed = NO;
    [_window center];
    [_window setFrameAutosaveName:@"GameWindow"]; /* restores the last size */

    _view = [[WKWebView alloc] initWithFrame:frame configuration:cfg];
    _view.navigationDelegate = self;
    _view.UIDelegate = self;
    _view.allowsBackForwardNavigationGestures = NO;
    _view.allowsMagnification = NO;
    @try
    {
        /* black (the window), not white, until the page paints */
        [_view setValue:@NO forKey:@"drawsBackground"];
    }
    @catch (NSException *e)
    {
    }
    if (@available(macOS 13.3, *))
        _view.inspectable = [NSProcessInfo.processInfo.environment[@"SDC_DEVTOOLS"]
                                isEqualToString:@"1"];
    _window.contentView = _view;

    NSURL *start = _url;
    if (self.playId.length)
    {
        NSString *frag = [@"play-" stringByAppendingString:self.playId];
        NSURLComponents *c = [NSURLComponents componentsWithURL:_url resolvingAgainstBaseURL:NO];
        c.fragment = frag; /* percent-encodes what a fragment can't hold */
        start = c.URL ?: _url;
    }
    [_view loadRequest:[NSURLRequest requestWithURL:start]];
    [_window makeKeyAndOrderFront:nil];
    [_window makeFirstResponder:_view];
    [NSApp activateIgnoringOtherApps:YES];
}

/* Reload where the page is: in a game its URL ends in #play-<game>, and the
 * reloaded page asks to play it again, which rejoins the running game. The
 * launch URL ends in #lobby, and the lobby would save and end the game. */
- (void)reloadPage:(id)sender
{
    NSURL *u = _view.URL;
    if ([u.host isEqualToString:@"127.0.0.1"] && u.port.intValue == _url.port.intValue)
        [_view reload];
    else
        [_view loadRequest:[NSURLRequest requestWithURL:_url]];
}

- (void)openDataFolder:(id)sender
{
    [NSWorkspace.sharedWorkspace openURL:[NSURL fileURLWithPath:
        [self.dataDir stringByAppendingPathComponent:@"crawl"]]];
}

/* the save backups (localserver.c; made by crawl's sdc-backups patch) */
- (void)openBackupsFolder:(id)sender
{
    NSString *dir = [[self.dataDir stringByAppendingPathComponent:@"crawl"]
                     stringByAppendingPathComponent:@"Backups"];
    [NSFileManager.defaultManager createDirectoryAtPath:dir
                            withIntermediateDirectories:YES attributes:nil error:NULL];
    [NSWorkspace.sharedWorkspace openURL:[NSURL fileURLWithPath:dir]];
}

/* only ever the local server; other links open in the default browser */
- (void)webView:(WKWebView *)webView
    decidePolicyForNavigationAction:(WKNavigationAction *)action
                    decisionHandler:(void (^)(WKNavigationActionPolicy))handler
{
    NSURL *u = action.request.URL;
    if ([u.host isEqualToString:@"127.0.0.1"] && u.port.intValue == _url.port.intValue)
    {
        handler(WKNavigationActionPolicyAllow);
        return;
    }
    if ([u.scheme isEqualToString:@"about"])
    {
        handler(WKNavigationActionPolicyAllow);
        return;
    }
    if (action.navigationType == WKNavigationTypeLinkActivated
        && ([u.scheme isEqualToString:@"https"] || [u.scheme isEqualToString:@"http"]))
        [NSWorkspace.sharedWorkspace openURL:u];
    handler(WKNavigationActionPolicyCancel);
}

/* target=_blank and window.open */
- (WKWebView *)webView:(WKWebView *)webView
    createWebViewWithConfiguration:(WKWebViewConfiguration *)configuration
               forNavigationAction:(WKNavigationAction *)action
                    windowFeatures:(WKWindowFeatures *)features
{
    NSURL *u = action.request.URL;
    if ([u.scheme isEqualToString:@"https"] || [u.scheme isEqualToString:@"http"])
        [NSWorkspace.sharedWorkspace openURL:u];
    return nil;
}

/* WebKit drops alert/confirm/prompt unless the app shows them */
- (void)webView:(WKWebView *)webView
    runJavaScriptAlertPanelWithMessage:(NSString *)message
                      initiatedByFrame:(WKFrameInfo *)frame
                     completionHandler:(void (^)(void))done
{
    NSAlert *a = [[NSAlert alloc] init];
    a.messageText = kTitle;
    a.informativeText = message;
    [a beginSheetModalForWindow:_window completionHandler:^(NSModalResponse r) { done(); }];
}

- (void)webView:(WKWebView *)webView
    runJavaScriptConfirmPanelWithMessage:(NSString *)message
                        initiatedByFrame:(WKFrameInfo *)frame
                       completionHandler:(void (^)(BOOL))done
{
    NSAlert *a = [[NSAlert alloc] init];
    a.messageText = kTitle;
    a.informativeText = message;
    [a addButtonWithTitle:@"OK"];
    [a addButtonWithTitle:@"Cancel"];
    [a beginSheetModalForWindow:_window completionHandler:^(NSModalResponse r) {
        done(r == NSAlertFirstButtonReturn);
    }];
}

- (void)webView:(WKWebView *)webView
    runJavaScriptTextInputPanelWithPrompt:(NSString *)prompt
                              defaultText:(NSString *)text
                         initiatedByFrame:(WKFrameInfo *)frame
                        completionHandler:(void (^)(NSString *))done
{
    NSAlert *a = [[NSAlert alloc] init];
    a.messageText = kTitle;
    a.informativeText = prompt;
    NSTextField *field = [[NSTextField alloc] initWithFrame:NSMakeRect(0, 0, 260, 24)];
    field.stringValue = text ?: @"";
    a.accessoryView = field;
    [a addButtonWithTitle:@"OK"];
    [a addButtonWithTitle:@"Cancel"];
    [a beginSheetModalForWindow:_window completionHandler:^(NSModalResponse r) {
        done(r == NSAlertFirstButtonReturn ? field.stringValue : nil);
    }];
}

/* the page's renderer crashed (or was killed for memory): load it again;
 * the server resends the running game */
- (void)webViewWebContentProcessDidTerminate:(WKWebView *)webView
{
    [self reloadPage:nil];
}

- (BOOL)applicationShouldTerminateAfterLastWindowClosed:(NSApplication *)app
{
    return !self.useBrowser;
}

- (BOOL)applicationSupportsSecureRestorableState:(NSApplication *)app
{
    return YES;
}

/* Dock icon clicked with the window closed (browser mode): open the page */
- (BOOL)applicationShouldHandleReopen:(NSApplication *)app hasVisibleWindows:(BOOL)visible
{
    if (self.useBrowser && _url)
        [NSWorkspace.sharedWorkspace openURL:_url];
    return YES;
}

/* Quitting hangs crawl up, which saves the game; wait for that (up to 10 s)
 * with the window already gone. */
- (NSApplicationTerminateReply)applicationShouldTerminate:(NSApplication *)app
{
    if (!_server || _stopping)
        return NSTerminateNow;
    _stopping = YES;
    [_window orderOut:nil];
    sdc_server *server = _server;
    dispatch_async(dispatch_get_global_queue(QOS_CLASS_USER_INITIATED, 0), ^{
        sdc_server_shutdown(server);
        dispatch_async(dispatch_get_main_queue(), ^{
            [NSApp replyToApplicationShouldTerminate:YES];
        });
    });
    return NSTerminateLater;
}

@end

int main(int argc, const char *argv[])
{
    @autoreleasepool
    {
        AppDelegate *d = [[AppDelegate alloc] init];
        d.port = kDefaultPort;
        NSArray<NSString *> *support = NSSearchPathForDirectoriesInDomains(
            NSApplicationSupportDirectory, NSUserDomainMask, YES);
        d.dataDir = [support.firstObject stringByAppendingPathComponent:kTitle];
        for (int i = 1; i < argc; i++)
        {
            NSString *a = @(argv[i]);
            if ([a isEqualToString:@"--port"] && i + 1 < argc)
                d.port = atoi(argv[++i]);
            else if ([a isEqualToString:@"--dir"] && i + 1 < argc)
                d.dataDir = [@(argv[++i]) stringByStandardizingPath];
            else if ([a isEqualToString:@"--browser"])
                d.useBrowser = YES;
            else if ([a isEqualToString:@"--debug"])
                d.debug = YES;
            else if ([a isEqualToString:@"--play"] && i + 1 < argc)
                d.playId = @(argv[++i]);
            /* anything else (e.g. -psn_... from older Finder) is ignored */
        }
        if (![d.dataDir isAbsolutePath])
            d.dataDir = [NSFileManager.defaultManager.currentDirectoryPath
                stringByAppendingPathComponent:d.dataDir];

        NSApplication *app = NSApplication.sharedApplication;
        app.activationPolicy = NSApplicationActivationPolicyRegular;
        app.delegate = d;
        [app run];
    }
    return 0;
}
