# The sign-in settings in, and out comes the change they need, or nothing when they're right already:
#  - sign-in may come back to $a (every address that's there is kept);
#  - somebody can come in with one tap, and give that account an email or a Google account later (docs/one-tap.md). A campus or an office
#    is one address to the internet, so more than Supabase's 30 new people an hour may come in from one.
# Used by .github/workflows/supabase-deploy.yml.
((.uri_allow_list // "") | split(",") | map(gsub("^\\s+|\\s+$"; "")) | map(select(. != ""))) as $have
| ([$a, $a + "/**"] - $have) as $new
| (if ($new | length) == 0 then {} else { uri_allow_list: ($have + $new | join(",")) } end)
+ (if .external_anonymous_users_enabled == true then {} else { external_anonymous_users_enabled: true } end)
+ (if .security_manual_linking_enabled == true then {} else { security_manual_linking_enabled: true } end)
+ (if (.rate_limit_anonymous_users // 0) >= 150 then {} else { rate_limit_anonymous_users: 150 } end)
| if . == {} then empty else . end
