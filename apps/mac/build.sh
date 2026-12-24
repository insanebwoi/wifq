#!/bin/zsh
# Builds Wifq.app and Wifq.dmg with tools every Mac has. Usage: ./build.sh https://wifq.example.com
# Without an address it opens the test site at http://localhost:4611.
set -e
cd "${0:a:h}"
SITE=${1:-http://localhost:4611}
[[ $SITE =~ '^(https://[a-z0-9.-]+|http://localhost:[0-9]+)$' ]] || { echo "Give the https:// address with no slash at the end."; exit 1; }
OUT=build; APP=$OUT/Wifq.app; rm -rf $OUT; mkdir -p $OUT
osacompile -l JavaScript -s -o $APP app.js
P=$APP/Contents/Info.plist
set_() { plutil -replace $1 $2 "$3" $P; }
set_ CFBundleIdentifier -string com.delogen.wifq.mac
set_ CFBundleName -string Wifq
set_ CFBundleDisplayName -string Wifq
set_ CFBundleShortVersionString -string 1.0
set_ CFBundleVersion -string 1
set_ LSMinimumSystemVersion -string 14.0
set_ LSApplicationCategoryType -string public.app-category.lifestyle
set_ NSHumanReadableCopyright -string "Private marriage matching"
set_ WifqURL -string $SITE
set_ CFBundleIconFile -string Wifq
set_ NSHighResolutionCapable -bool true
set_ NSAppTransportSecurity -json '{"NSAllowsLocalNetworking":true}'
plutil -remove CFBundleIconName $P 2>/dev/null || true
for k in $(plutil -convert json -o - $P | grep -oE 'NS[A-Za-z]+UsageDescription'); do plutil -remove $k $P; done # it asks for none of these
rm -f $APP/Contents/Resources/applet.icns $APP/Contents/Resources/Assets.car
cp Wifq.icns $APP/Contents/Resources/Wifq.icns
xattr -cr $APP; codesign --force --deep -s - $APP
STAGE=$(mktemp -d); cp -R $APP $STAGE/; ln -s /Applications $STAGE/Applications
hdiutil create -quiet -volname Wifq -srcfolder $STAGE -format UDZO -ov $OUT/Wifq.dmg; rm -rf $STAGE
# Only an app that opens the real address goes on the download page.
[[ $SITE == https://* ]] && mkdir -p ../../downloads && cp $OUT/Wifq.dmg ../../downloads/Wifq.dmg
echo "$OUT/Wifq.app and $OUT/Wifq.dmg open $SITE"
