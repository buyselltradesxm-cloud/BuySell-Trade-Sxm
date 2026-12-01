# Lower Pro Starter from 24.99 to 9.99 USD/month on Stripe and PayPal (LIVE).
# Run in a real terminal. Keys are typed hidden and are never saved.
# Safe to run again: anything already at 9.99 is left alone.
$ErrorActionPreference = 'Stop'
$ProjectRef = 'szhaxlmronirhnntlwyb'
$New = '9.99'; $NewCents = 999

function Read-Hidden($Prompt) { (Read-Host $Prompt -AsSecureString | ConvertFrom-SecureString -AsPlainText).Trim() }

if ((Read-Host "Type YES to lower the LIVE Pro Starter price to $New USD/month") -cne 'YES') { Write-Host 'Cancelled. Nothing was changed.'; return }

# ---- Stripe: prices cannot be edited, so create a new one and point the app at it
$key = Read-Hidden 'Stripe LIVE secret key (press Enter to skip Stripe)'
if ($key) {
  if ($key -notmatch '^(sk|rk)_live_51RMcyaQplshpsW9H') { throw 'Not a live key of the Korek Digital Stripe account. Nothing was changed.' }
  $h = @{ Authorization = "Bearer $key" }
  $api = 'https://api.stripe.com/v1'
  $old = Invoke-RestMethod "$api/prices/price_1UPpawQplshpsW9HUONiLLkJ" -Headers $h
  $price = (Invoke-RestMethod "$api/prices?product=$($old.product)&active=true&limit=100" -Headers $h).data |
    Where-Object { $_.unit_amount -eq $NewCents -and $_.currency -eq 'usd' -and $_.recurring.interval -eq 'month' -and $_.recurring.interval_count -eq 1 } |
    Select-Object -First 1
  if (-not $price) {
    $price = Invoke-RestMethod -Method Post "$api/prices" -Headers $h -Body @{
      product = $old.product; currency = 'usd'; unit_amount = $NewCents; 'recurring[interval]' = 'month' }
  }
  npx -y supabase secrets set "STRIPE_PRICE_PRO_STARTER=$($price.id)" --project-ref $ProjectRef
  if ($LASTEXITCODE -ne 0) { throw 'Stripe price exists, but Supabase was not updated. Run the script again.' }
  Write-Host "Stripe done: $($price.id) = $New USD/month"
}

# ---- PayPal: the same plan keeps its id, only its price changes
$id = (Read-Host 'PayPal LIVE Client ID (press Enter to skip PayPal)').Trim()
if ($id) {
  $secret = Read-Hidden 'PayPal LIVE Secret'
  $api = 'https://api-m.paypal.com'
  $basic = [Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes("${id}:$secret"))
  $token = (Invoke-RestMethod -Method Post "$api/v1/oauth2/token" -Headers @{ Authorization = "Basic $basic" } -Body 'grant_type=client_credentials' -ContentType 'application/x-www-form-urlencoded').access_token
  $h = @{ Authorization = "Bearer $token" }
  $product = @((Invoke-RestMethod "$api/v1/catalogs/products?page_size=20" -Headers $h).products | Where-Object name -eq 'Buy Sell Trade SXM Pro Subscription')
  if ($product.Count -ne 1) { throw "Expected 1 PayPal product, found $($product.Count). PayPal was not changed." }
  $plans = @((Invoke-RestMethod "$api/v1/billing/plans?product_id=$($product[0].id)&page_size=20" -Headers $h).plans | Where-Object { $_.name -eq 'Pro Starter' -and $_.status -eq 'ACTIVE' })
  if ($plans.Count -ne 1) { throw "Expected 1 active 'Pro Starter' plan, found $($plans.Count). PayPal was not changed." }
  $url = "$api/v1/billing/plans/$($plans[0].id)"
  $amount = (Invoke-RestMethod $url -Headers $h).billing_cycles[0].pricing_scheme.fixed_price.value
  if ([decimal]$amount -ne [decimal]$New) {
    $body = @{ pricing_schemes = @(@{ billing_cycle_sequence = 1; pricing_scheme = @{ fixed_price = @{ value = $New; currency_code = 'USD' } } }) } | ConvertTo-Json -Depth 6
    Invoke-RestMethod -Method Post "$url/update-pricing-schemes" -Headers $h -Body $body -ContentType 'application/json' | Out-Null
    $amount = (Invoke-RestMethod $url -Headers $h).billing_cycles[0].pricing_scheme.fixed_price.value
  }
  if ([decimal]$amount -ne [decimal]$New) { throw "PayPal still shows $amount. Check the plan in PayPal." }
  Write-Host "PayPal done: Pro Starter = $amount USD/month"
}
Write-Host 'Finished. Tell Claude which parts said "done". The price shown on the website is changed last.'
