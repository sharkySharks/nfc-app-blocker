import { StyleSheet } from 'react-native';

export const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
    gap: 16,
  },
  containerLocked: {
    backgroundColor: '#1a1a1a',
  },
  title: {
    fontSize: 22,
    fontWeight: '700',
    color: '#888',
  },
  permissionsBox: {
    width: '100%',
    padding: 14,
    backgroundColor: '#fff',
    borderRadius: 10,
    gap: 10,
    alignItems: 'center',
  },
  permButton: {
    backgroundColor: '#0277bd',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 8,
  },
  section: {
    width: '100%',
  },
  dropdown: {
    backgroundColor: '#fff',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  placeholderStyle: {
    fontSize: 16,
    color: '#888',
  },
  selectedTextStyle: {
    fontSize: 13,
    color: '#111',
  },
  inputSearchStyle: {
    height: 40,
    fontSize: 15,
    borderRadius: 8,
  },
  selectedChip: {
    borderRadius: 8,
    backgroundColor: '#e0e0e0',
  },
  durationRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    justifyContent: 'center',
  },
  pill: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#e0e0e0',
  },
  pillActive: {
    backgroundColor: '#111',
  },
  pillText: {
    fontSize: 13,
    fontWeight: '600',
    color: '#333',
  },
  pillTextActive: {
    color: '#fff',
  },
  status: {
    fontSize: 28,
    fontWeight: '800',
    color: '#d9534f',
  },
  timerText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#f0ad4e',
  },
  button: {
    paddingHorizontal: 28,
    paddingVertical: 16,
    borderRadius: 10,
  },
  lockButton: {
    backgroundColor: '#111',
  },
  unlockButton: {
    backgroundColor: '#2e7d32',
  },
  buttonDisabled: {
    opacity: 0.4,
  },
  buttonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
  },
  emergencyButton: {
    marginTop: 8,
    paddingVertical: 10,
    paddingHorizontal: 16,
  },
  emergencyText: {
    color: '#aaa',
    fontSize: 14,
    textDecorationLine: 'underline',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalCard: {
    width: '100%',
    backgroundColor: '#222',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    gap: 16,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#fff',
  },
  modalBody: {
    fontSize: 15,
    color: '#ccc',
    textAlign: 'center',
    lineHeight: 22,
  },
  modalCountdown: {
    fontSize: 48,
    fontWeight: '800',
    color: '#f0ad4e',
    marginVertical: 8,
  },
  cancelButton: {
    backgroundColor: '#333',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 10,
  },
  cancelButtonText: {
    color: '#fff',
    fontSize: 15,
    fontWeight: '600',
  },
    profileBar: {
    width: '100%',
    alignItems: 'center',
    gap: 8,
  },
  profileScroll: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: 4,
  },
  profileChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#e0e0e0',
  },
  profileChipActive: {
    backgroundColor: '#0277bd',
  },
  profileChipText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
  },
  profileChipTextActive: {
    color: '#fff',
  },
  addProfileChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#0277bd',
    borderStyle: 'dashed',
  },
  addProfileText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#0277bd',
  },
  deleteProfileText: {
    fontSize: 13,
    color: '#d9534f',
    textDecorationLine: 'underline',
  },
  textInput: {
    width: '100%',
    backgroundColor: '#333',
    color: '#fff',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 16,
  },
  modalRow: {
    flexDirection: 'row',
    gap: 12,
  },
  saveButton: {
    backgroundColor: '#0277bd',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 10,
  },
    nfcBox: {
    width: '100%',
    alignItems: 'center',
    gap: 8,
  },
  nfcInfo: {
    fontSize: 13,
    fontWeight: '600',
    color: '#888',
  },
  nfcWarning: {
    fontSize: 13,
    fontWeight: '600',
    color: '#d9534f',
    textAlign: 'center',
  },
  nfcButtonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  nfcButton: {
    backgroundColor: '#455a64',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 8,
  },
  nfcButtonActive: {
    backgroundColor: '#ef6c00',
  },
  clearTagsButton: {
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  clearTagsText: {
    color: '#d9534f',
    fontSize: 13,
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
});
