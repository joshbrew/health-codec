AppSettingsPage({
  build(props) {
    const read = (key, fallback = '') => props.settingsStorage.getItem(key) || fallback;
    const input = (key, title, placeholder) => TextInput({ label: title, placeholder, value: read(key), onChange: value => props.settingsStorage.setItem(key, value) });
    return Section({ style: { padding: '16px' } }, [
      Text({ style: { fontSize: '22px', fontWeight: 'bold' } }, 'Health Codec'),
      Text({}, 'Watch → phone → your Google Drive. Zepp Cloud is not required.'),
      Text({}, 'Choose sensors and delivery intervals on the watch. Background collection uses passive readings and defaults to one minute.'),
      input('hc_endpoint', 'Your companion endpoint', 'https://your-host.example/snapshots'),
      input('hc_pairing', 'Device pairing token', 'Pairing token from your own host'),
      Text({}, 'The pairing token allows only sensor uploads. Google tokens and sharing administration remain on your host.'),
      Text({ style: { marginTop: '18px' } }, 'Google account, destination and sharing'),
      Text({}, 'Open your host’s dashboard in your browser to sign in, choose a dataset, add named readers/editors, or explicitly enable anyone-with-link reading. No Google client secret is installed on this watch.'),
      Text({}, `Latest delivery: ${read('hc_delivery', 'No data delivered yet')}`),
      Button({ label: 'Pause uploads on this phone', onClick: () => props.settingsStorage.setItem('hc_paused', 'true') }),
      Button({ label: 'Resume uploads on this phone', onClick: () => props.settingsStorage.setItem('hc_paused', 'false') }),
      Text({}, `Phone queue: ${read('hc_pending', '0')} snapshots. Delivery resumes when this companion runs and the configured host is reachable.`),
      Text({ style: { marginTop: '18px' } }, 'Care companion · separate from sensor uploads'),
      input('hc_care_endpoint', 'Care host URL', 'https://your-care-host.example'),
      input('hc_care_token', 'Watch-only care token', 'Create this in Task Manager → Care companion → Setup'),
      Text({}, 'Use the watch-scoped token, never your owner or helper token. Care Today supports check-ins, snoozing, help requests and message acknowledgements. Enable background care reminders on the watch.'),
      Text({}, `Care status: ${read('hc_care_status', 'Not paired')}`),
      Text({}, `Declined/expired care actions needing review: ${read('hc_care_failed_count', '0')}. Recheck the current task or plan in Task Manager before submitting it again.`),
      Button({ label: 'Clear reviewed care-action diagnostics', onClick: () => { props.settingsStorage.setItem('hc_care_failed', '[]');props.settingsStorage.setItem('hc_care_failed_count', '0'); } }),
    ]);
  },
});
