import { Modal, View, Text, TouchableOpacity, StyleSheet, ScrollView, Linking } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { PRIVACY_URL } from '../lib/consent';
import { GOLD, GOLD_LT, GOLD_DIM, TEXT, TEXT2, BG, BORDER, CINZEL, CINZEL_BOLD, GARAMOND_ITALIC } from '../lib/theme';

export default function AIConsentModal({ visible, consented, onAgree, onDecline }) {
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onDecline}>
      <View style={styles.backdrop}>
        <View style={styles.card}>
          <LinearGradient colors={['rgba(232,191,58,0.08)', 'rgba(5,2,13,0.96)']} style={StyleSheet.absoluteFill} />
          <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>
            <Text style={styles.title}>✦  HOW YOUR READINGS ARE MADE  ✦</Text>

            <Text style={styles.body}>
              Numeris Oracle uses third-party artificial intelligence services to write and speak your readings.
              To create a reading, the following is sent from your device:
            </Text>

            <Text style={styles.item}>◆  Names and birth dates you enter for yourself or others</Text>
            <Text style={styles.item}>◆  Heritage and blood type, if you choose to add them</Text>
            <Text style={styles.item}>◆  Questions, notes, and other details you type into a reading</Text>

            <Text style={styles.heading}>WHO RECEIVES IT</Text>
            <Text style={styles.item}>
              ◆  <Text style={styles.strong}>Anthropic (Claude)</Text> — generates the written readings
            </Text>
            <Text style={styles.item}>
              ◆  <Text style={styles.strong}>OpenAI</Text> — converts a reading to speech, only when you play the Oracle Voice
            </Text>
            <Text style={styles.body}>
              Requests pass through our servers on Cloudflare. The Privacy Policy explains how each service
              handles your data.
            </Text>

            <Text style={styles.note}>
              Only enter details about other people with their permission. You can change this choice any time
              from the Privacy link on the home screen.
            </Text>

            <TouchableOpacity onPress={() => Linking.openURL(PRIVACY_URL)} style={styles.linkWrap}>
              <Text style={styles.link}>Read the Privacy Policy</Text>
            </TouchableOpacity>

            <TouchableOpacity style={styles.btn} onPress={onAgree} activeOpacity={0.8}>
              <Text style={styles.btnText}>{consented ? 'KEEP SHARING ON' : 'I AGREE'}</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.declineBtn} onPress={onDecline} activeOpacity={0.75}>
              <Text style={styles.declineText}>{consented ? 'Withdraw Consent' : 'Not Now'}</Text>
            </TouchableOpacity>
            {!consented && (
              <Text style={styles.declineNote}>Readings can't be created without sharing this data.</Text>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(3,1,8,0.85)', alignItems: 'center', justifyContent: 'center', padding: 20 },
  card: { width: '100%', maxWidth: 440, maxHeight: '90%', borderWidth: 1, borderColor: BORDER, borderRadius: 8, overflow: 'hidden', backgroundColor: '#12082a' },
  scroll: { padding: 24 },
  title: { fontFamily: CINZEL_BOLD, fontSize: 13, letterSpacing: 2, color: GOLD, textAlign: 'center', marginBottom: 18 },
  heading: { fontFamily: CINZEL, fontSize: 10, letterSpacing: 2, color: GOLD_DIM, marginTop: 14, marginBottom: 8 },
  body: { fontFamily: GARAMOND_ITALIC, fontSize: 15, color: TEXT, lineHeight: 23, marginBottom: 10 },
  item: { fontFamily: GARAMOND_ITALIC, fontSize: 15, color: TEXT, lineHeight: 23, marginBottom: 6, paddingLeft: 4 },
  strong: { color: GOLD_LT, fontStyle: 'normal' },
  note: { fontFamily: GARAMOND_ITALIC, fontSize: 13, color: TEXT2, lineHeight: 20, marginTop: 6 },
  linkWrap: { alignItems: 'center', marginTop: 14 },
  link: { fontFamily: GARAMOND_ITALIC, fontSize: 14, color: GOLD_DIM, textDecorationLine: 'underline' },
  btn: { marginTop: 20, backgroundColor: GOLD, borderRadius: 4, paddingVertical: 14, alignItems: 'center' },
  btnText: { fontFamily: CINZEL_BOLD, fontSize: 13, letterSpacing: 2, color: BG },
  declineBtn: { alignItems: 'center', paddingVertical: 14 },
  declineText: { fontFamily: CINZEL, fontSize: 12, color: GOLD_DIM, letterSpacing: 1 },
  declineNote: { fontFamily: GARAMOND_ITALIC, fontSize: 12, color: TEXT2, textAlign: 'center' },
});
