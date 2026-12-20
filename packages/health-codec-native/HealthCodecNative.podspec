Pod::Spec.new do |s|
  s.name = 'HealthCodecNative'
  s.version = '0.1.0'
  s.summary = 'Read-only local HealthKit bridge for health-codec.'
  s.homepage = 'https://github.com/joshbrew'
  s.license = { :type => 'UNLICENSED' }
  s.author = 'health-codec contributors'
  s.source = { :path => '.' }
  s.source_files = 'ios/Sources/**/*.{swift,h,m}'
  s.ios.deployment_target = '15.0'
  s.swift_version = '5.9'
  s.dependency 'Capacitor', '~> 8.0'
  s.frameworks = 'HealthKit'
end
