// Tarkeeb · ترکیب — Android app.
// The app shows the Tarkeeb web app (https://tarkeeb.pages.dev) in a WebView.
// Updates: every deploy of the website reaches the app on its next start (no Play Store review).
// Offline: the website's service worker keeps a full copy on the phone after the first start.
import { useCallback, useEffect, useRef, useState } from 'react';
import { BackHandler, Dimensions, Keyboard, Linking, Pressable, StatusBar, StyleSheet, Text, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView, type WebViewMessageEvent, type WebViewNavigation } from 'react-native-webview';
import * as SplashScreen from 'expo-splash-screen';
import * as Sharing from 'expo-sharing';
import { File, Paths } from 'expo-file-system';
import Constants from 'expo-constants';
import { NavigationBar } from 'expo-navigation-bar';
import { useKeepAwake } from 'expo-keep-awake';

export const SITE = 'https://tarkeeb.pages.dev/';
const ORIGIN = 'https://tarkeeb.pages.dev';
const TEAL = '#0b6b5d';
const PAGE = '#f6f2e8';
const NAV = '#ffffff';   // the web app's bottom nav: the strip under it (gesture bar / 3 buttons) has the same colour
const VERSION = Constants.expoConfig?.version ?? '1.0.0';

SplashScreen.preventAutoHideAsync();

// before the page's own code runs: tell the web app it is inside the Android app
const BEFORE = `window.TARKEEB_APP = { platform: 'android', version: ${JSON.stringify(VERSION)} }; true;`;
// hardware back: the web app closes a sheet / goes back itself, or says there is nothing left ('exit')
const BACK = `(function () {
  var r = 'nav';
  try { if (typeof window.tkBack === 'function') r = window.tkBack(); } catch (e) {}
  window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'back', r: r }));
})(); true;`;

function isOwnPage(url: string) {
  return url.startsWith(ORIGIN) && !/\.pdf(\?|#|$)/i.test(url);
}

async function savePdf(name: string, b64: string) {
  const safe = name.replace(/[^\w.\-]+/g, '_') || 'worksheet.pdf';
  const file = new File(Paths.cache, safe);
  if (file.exists) file.delete();
  file.create();
  file.write(b64, { encoding: 'base64' });
  if (await Sharing.isAvailableAsync()) {
    await Sharing.shareAsync(file.uri, { mimeType: 'application/pdf', dialogTitle: name, UTI: 'com.adobe.pdf' });
  }
}

function Tarkeeb() {
  useKeepAwake();                  // the screen stays on while the app is open (teachers read from it in class)
  const web = useRef<any>(null);   // WebView instance (goBack, injectJavaScript)
  const canBack = useRef(false);
  const [failed, setFailed] = useState(false);
  const [key, setKey] = useState(0);

  const hideSplash = useCallback(() => { SplashScreen.hideAsync().catch(() => {}); }, []);
  // never keep the splash longer than 8 s, even on a very slow phone or network
  useEffect(() => { const t = setTimeout(hideSplash, 8000); return () => clearTimeout(t); }, [hideSplash]);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (failed) return false;            // offline screen: back closes the app
      web.current?.injectJavaScript(BACK);
      return true;
    });
    return () => sub.remove();
  }, [failed]);

  const onMessage = useCallback((e: WebViewMessageEvent) => {
    let m: any;
    try { m = JSON.parse(e.nativeEvent.data); } catch { return; }
    if (m?.type === 'back') {
      if (m.r === 'exit') BackHandler.exitApp();
      else if (m.r === 'nav') { if (canBack.current) web.current?.goBack(); else BackHandler.exitApp(); }
    } else if (m?.type === 'offlineReady') {
      console.log('TARKEEB_OFFLINE_READY');   // the website is saved on the phone: the app now works without internet
    } else if (m?.type === 'savePdf' && typeof m.b64 === 'string') {
      savePdf(String(m.name || 'worksheet.pdf'), m.b64).catch(() => {});
    }
  }, []);

  // links to other sites (tafsir.app, corpus…) and PDFs open outside the app
  const onShouldStart = useCallback((req: WebViewNavigation) => {
    const url = req.url;
    if (url.startsWith('about:') || url.startsWith('data:') || url.startsWith('blob:')) return true;
    if (isOwnPage(url)) return true;
    Linking.openURL(url).catch(() => {});
    return false;
  }, []);

  if (failed) {
    return (
      <View style={[styles.fill, styles.offline]}>
        <Text style={styles.title}>Tarkeeb · ترکیب</Text>
        <Text style={styles.msg}>
          Please connect to the internet once. Tarkeeb then saves everything on this phone and works without internet.
        </Text>
        <Text style={[styles.msg, styles.ur]}>
          پہلی بار انٹرنیٹ سے جوڑیں۔ اس کے بعد ترکیب سب کچھ فون میں محفوظ کر لے گی اور بغیر انٹرنیٹ چلے گی۔
        </Text>
        <Pressable style={styles.btn} onPress={() => { setFailed(false); setKey(k => k + 1); }}>
          <Text style={styles.btnText}>Try again · دوبارہ کوشش کریں</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <WebView
      key={key}
      ref={web}
      source={{ uri: SITE }}
      style={styles.web}
      containerStyle={styles.web}
      injectedJavaScriptBeforeContentLoaded={BEFORE}
      onMessage={onMessage}
      onShouldStartLoadWithRequest={onShouldStart}
      onNavigationStateChange={(s: WebViewNavigation): void => { canBack.current = s.canGoBack; }}
      onLoadEnd={e => { hideSplash(); if (/not available|ERR_/i.test(e.nativeEvent.title || '')) setFailed(true); }}
      onError={() => { hideSplash(); setFailed(true); }}
      renderError={() => { setTimeout(() => setFailed(true), 0); return <View style={[styles.fill, { backgroundColor: PAGE }]} />; }}
      onRenderProcessGone={() => setKey(k => k + 1)}
      javaScriptEnabled
      domStorageEnabled
      cacheEnabled
      cacheMode="LOAD_DEFAULT"
      allowFileAccess={false}
      allowsInlineMediaPlayback
      setSupportMultipleWindows={false}
      textZoom={100}
      overScrollMode="never"
      pullToRefreshEnabled={false}
      mixedContentMode="never"
      androidLayerType="hardware"
      originWhitelist={['https://*', 'about:*', 'data:*', 'blob:*']}
      testID="tarkeeb-web"
    />
  );
}

// The phone's status bar (top) and gesture bar / buttons (bottom) are kept free; when the keyboard is open the page
// ends above it, so the search box and its results stay visible.
function Frame() {
  const ins = useSafeAreaInsets();
  const [kb, setKb] = useState(0);
  useEffect(() => {
    // from the keyboard's top edge to the bottom of the screen (the app draws edge to edge on every Android version)
    const a = Keyboard.addListener('keyboardDidShow', e => {
      const fromTop = Dimensions.get('screen').height - e.endCoordinates.screenY;
      setKb(Math.max(e.endCoordinates.height, fromTop > 0 ? fromTop : 0));
    });
    const b = Keyboard.addListener('keyboardDidHide', () => setKb(0));
    return () => { a.remove(); b.remove(); };
  }, []);
  return (
    <View style={[styles.fill, { backgroundColor: TEAL, paddingTop: ins.top }]}>
      <View style={[styles.fill, { backgroundColor: NAV, paddingBottom: Math.max(ins.bottom, kb), paddingLeft: ins.left, paddingRight: ins.right }]}>
        <Tarkeeb />
      </View>
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <StatusBar barStyle="light-content" />
      {/* dark system buttons / gesture handle on the white strip under the nav (light icons on teal at the top) */}
      <NavigationBar style="light" />
      <Frame />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  web: { flex: 1, backgroundColor: TEAL },
  offline: { alignItems: 'center', justifyContent: 'center', padding: 28, backgroundColor: PAGE },
  title: { fontSize: 26, fontWeight: '800', color: TEAL, marginBottom: 18 },
  msg: { fontSize: 16, lineHeight: 24, color: '#1d2421', textAlign: 'center', marginBottom: 12 },
  ur: { fontSize: 18, lineHeight: 32, writingDirection: 'rtl' },
  btn: { marginTop: 18, backgroundColor: TEAL, borderRadius: 999, paddingHorizontal: 22, paddingVertical: 12 },
  btnText: { color: '#fff', fontSize: 16, fontWeight: '700' },
});
