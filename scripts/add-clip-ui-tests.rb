#!/usr/bin/env ruby
# Adds (once) the ClipUITests target and its shared scheme to ios/App/App.xcodeproj.
# Needs the xcodeproj gem (CocoaPods ships it). Idempotent.
require 'xcodeproj'

project = Xcodeproj::Project.open('ios/App/App.xcodeproj')
clip = project.targets.find { |t| t.name == 'Clip' } or abort 'no Clip target'
SETTINGS = {
  'PRODUCT_NAME' => 'ClipUITests',
  'PRODUCT_BUNDLE_IDENTIFIER' => 'com.johncorser.yall.ClipUITests',
  'TEST_TARGET_NAME' => 'Clip',
  'GENERATE_INFOPLIST_FILE' => 'YES',
  'SWIFT_VERSION' => '5.0',
  'DEVELOPMENT_TEAM' => 'JW5SC3NYUV',
  'CODE_SIGN_STYLE' => 'Automatic',
  'TARGETED_DEVICE_FAMILY' => '1,2',
  'IPHONEOS_DEPLOYMENT_TARGET' => '17.0',
}.freeze

target = project.targets.find { |t| t.name == 'ClipUITests' }
if target
  target.build_configurations.each { |c| c.build_settings.merge!(SETTINGS) }
  project.save
  puts 'ClipUITests settings refreshed'
else
  target = project.new_target(:ui_test_bundle, 'ClipUITests', :ios, '17.0')
  group = project.main_group.find_subpath('ClipUITests', true)
  group.set_source_tree('<group>')
  group.set_path('ClipUITests')
  file = group.new_file('ClipUITests.swift')
  target.add_file_references([file])
  target.add_dependency(clip)
  target.build_configurations.each { |c| c.build_settings.merge!(SETTINGS) }
  project.save
  puts 'added ClipUITests target'
end

scheme_path = Xcodeproj::XCScheme.shared_data_dir('ios/App/App.xcodeproj') + 'ClipUITests.xcscheme'
unless File.exist?(scheme_path)
  project = Xcodeproj::Project.open('ios/App/App.xcodeproj')
  tests = project.targets.find { |t| t.name == 'ClipUITests' }
  scheme = Xcodeproj::XCScheme.new
  scheme.add_build_target(clip)
  scheme.add_test_target(tests)
  scheme.save_as('ios/App/App.xcodeproj', 'ClipUITests', true)
  puts 'added ClipUITests scheme'
end
