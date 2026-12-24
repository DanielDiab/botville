// The notifier of Botville: a tiny app, compiled on this Mac by collect.py, so that a notification of macOS carries
// the name «Botville» and, when it is clicked, says which session it was about. It is not a service: it opens to
// post one notification, or because one was clicked, and closes.
//
//   botville <id> <title> <text> [<sound>]   posts it. Says on stdout: «ok», «pide» (the person has not told macOS yet
//                                            whether it may: this one was not shown) or «no» (the person said no).
//   botville                                 macOS opened it for a click: takes the person to that session.
//   botville <id>                            the same as a click on the notification of that session.
#import <AppKit/AppKit.h>
#import <UserNotifications/UserNotifications.h>

#ifndef PORT
#define PORT 4777
#endif

static void say(const char *word) { puts(word); fflush(stdout); }
static void leave(void) { dispatch_async(dispatch_get_main_queue(), ^{ exit(0); }); }
static void leaveAfter(int seconds) { dispatch_after(dispatch_time(DISPATCH_TIME_NOW, seconds * NSEC_PER_SEC), dispatch_get_main_queue(), ^{ exit(0); }); }

// Asks the reader to bring the session to the front, as the page does. If it cannot, the page opens.
static void go(NSString *sid) {
  NSURLComponents *at = [NSURLComponents componentsWithString:[NSString stringWithFormat:@"http://localhost:%d/focus", PORT]];
  at.queryItems = @[[NSURLQueryItem queryItemWithName:@"id" value:sid]];
  NSMutableURLRequest *ask = [NSMutableURLRequest requestWithURL:at.URL cachePolicy:NSURLRequestReloadIgnoringLocalCacheData timeoutInterval:25];
  ask.HTTPMethod = @"POST";
  [ask setValue:@"1" forHTTPHeaderField:@"X-Agentes"];
  [[NSURLSession.sharedSession dataTaskWithRequest:ask completionHandler:^(NSData *body, NSURLResponse *answer, NSError *error) {
    // Without an answer the reader is closed, and so is the page: there is nowhere to go.
    if (!error && !body.length)
      [NSWorkspace.sharedWorkspace openURL:[NSURL URLWithString:[NSString stringWithFormat:@"http://localhost:%d/", PORT]]];
    say(error ? "cerrado" : body.length ? "sesion" : "pagina");
    leave();
  }] resume];
}

@interface Botville : NSObject <NSApplicationDelegate, UNUserNotificationCenterDelegate>
@end
@implementation Botville
- (void)userNotificationCenter:(UNUserNotificationCenter *)center didReceiveNotificationResponse:(UNNotificationResponse *)response withCompletionHandler:(void (^)(void))done {
  NSString *sid = response.notification.request.content.userInfo[@"id"];
  if (sid && [response.actionIdentifier isEqualToString:UNNotificationDefaultActionIdentifier]) go(sid); else leave();
  done();
}
- (void)userNotificationCenter:(UNUserNotificationCenter *)center willPresentNotification:(UNNotification *)note withCompletionHandler:(void (^)(UNNotificationPresentationOptions))done {
  done(UNNotificationPresentationOptionBanner | UNNotificationPresentationOptionList | UNNotificationPresentationOptionSound);
}
- (void)applicationDidFinishLaunching:(NSNotification *)_ {
  NSArray<NSString *> *args = NSProcessInfo.processInfo.arguments;
  UNUserNotificationCenter *center = UNUserNotificationCenter.currentNotificationCenter;
  if (args.count == 2 && ![args[1] hasPrefix:@"-"]) return go(args[1]);
  if (args.count < 4) return leaveAfter(30);
  [center getNotificationSettingsWithCompletionHandler:^(UNNotificationSettings *now) {
    // macOS says «denied» from the moment it asks: only an answer the person gave counts as a no.
    NSUserDefaults *mine = NSUserDefaults.standardUserDefaults;
    if (now.authorizationStatus == UNAuthorizationStatusDenied) { say([mine boolForKey:@"respondido"] ? "no" : "pide"); return leave(); }
    if (now.authorizationStatus == UNAuthorizationStatusNotDetermined) {
      say("pide");
      [center requestAuthorizationWithOptions:UNAuthorizationOptionAlert | UNAuthorizationOptionSound completionHandler:^(BOOL yes, NSError *error) {
        if (!error) [mine setBool:YES forKey:@"respondido"];
        leave();
      }];
      // The question goes away with the app: it stays long enough to be read and answered.
      return leaveAfter(120);
    }
    [mine setBool:YES forKey:@"respondido"];
    UNMutableNotificationContent *note = [UNMutableNotificationContent new];
    note.title = args[2];
    note.body = args[3];
    note.userInfo = @{@"id": args[1]};
    note.threadIdentifier = args[1];
    if (args.count > 4) note.sound = UNNotificationSound.defaultSound;
    // One per session: the last one takes the place of the one before.
    [center addNotificationRequest:[UNNotificationRequest requestWithIdentifier:args[1] content:note trigger:nil] withCompletionHandler:^(NSError *error) {
      say(error ? "error" : "ok");
      leaveAfter(1);
    }];
  }];
}
@end

int main(void) {
  @autoreleasepool {
    NSApplication *app = NSApplication.sharedApplication;
    Botville *me = [Botville new];
    app.activationPolicy = NSApplicationActivationPolicyAccessory;
    app.delegate = me;
    // Before the app finishes opening, or the click that opened it is lost.
    UNUserNotificationCenter.currentNotificationCenter.delegate = me;
    [app run];
  }
  return 0;
}
