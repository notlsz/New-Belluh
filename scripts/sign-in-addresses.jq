# The sign-in settings in, and out comes the change that lets sign-in come back to $a, or nothing when it already can.
# Keeps every address that's there. Used by .github/workflows/supabase-deploy.yml.
((.uri_allow_list // "") | split(",") | map(gsub("^\\s+|\\s+$"; "")) | map(select(. != ""))) as $have
| ([$a, $a + "/**"] - $have) as $new
| if ($new | length) == 0 then empty else { uri_allow_list: ($have + $new | join(",")) } end
