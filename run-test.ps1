$ErrorActionPreference = 'Stop'

if (Test-Path data.json) { Remove-Item data.json }

$server = Start-Process node -ArgumentList 'app.js' -PassThru -WindowStyle Hidden
Start-Sleep -Seconds 2

function Invoke-Api($method, $path, $body = $null) {
    $uri = "http://localhost:5001$path"
    $params = @{ Method = $method; Uri = $uri; ContentType = 'application/json' }
    if ($body) { $params.Body = ($body | ConvertTo-Json) }
    try {
        $response = Invoke-WebRequest @params -UseBasicParsing
        return @{ status = [int]$response.StatusCode; body = $response.Content }
    } catch {
        return @{ status = [int]$_.Exception.Response.StatusCode; body = '' }
    }
}

function Assert($label, $condition) {
    if ($condition) { Write-Host "  PASS  $label" -ForegroundColor Green }
    else            { Write-Host "  FAIL  $label" -ForegroundColor Red; $script:failed++ }
}

$script:failed = 0

Write-Host "`nGET /categories"
$r = Invoke-Api GET /categories
$cats = $r.body | ConvertFrom-Json
Assert "status 200"      ($r.status -eq 200)
Assert "3 categories"    ($cats.Count -eq 3)
Assert "has General"     ($cats | Where-Object name -eq General)
Assert "has Technology"  ($cats | Where-Object name -eq Technology)
Assert "has Random"      ($cats | Where-Object name -eq Random)

Write-Host "`nGET /posts (empty)"
$r = Invoke-Api GET /posts
Assert "status 200"      ($r.status -eq 200)
Assert "empty array"     ($r.body.Trim() -eq '[]')

Write-Host "`nGET /posts/generateSampleData"
$r = Invoke-Api GET /posts/generateSampleData
Assert "status 200"      ($r.status -eq 200)

Write-Host "`nGET /posts after seed"
$r = Invoke-Api GET /posts
$posts = $r.body | ConvertFrom-Json
Assert "3 posts"         ($posts.Count -eq 3)
Assert "has category"    ($posts[0].category -ne $null)
Assert "newest first"    ($posts[0].timeStamp -ge $posts[-1].timeStamp)

Write-Host "`nGET /posts?categoryId=2"
$r = Invoke-Api GET '/posts?categoryId=2'
$filtered = $r.body | ConvertFrom-Json
Assert "status 200"      ($r.status -eq 200)
Assert "all catId=2"     (($filtered | Where-Object { $_.categoryId -ne 2 }).Count -eq 0)

Write-Host "`nGET /posts/:id"
$r = Invoke-Api GET "/posts/$($posts[0].id)"
$p = $r.body | ConvertFrom-Json
Assert "status 200"      ($r.status -eq 200)
Assert "correct id"      ($p.id -eq $posts[0].id)
Assert "nested category" ($p.category.id -eq $p.categoryId)

$r = Invoke-Api GET /posts/9999
Assert "404 unknown"     ($r.status -eq 404)

Write-Host "`nPOST /posts"
$r = Invoke-Api POST /posts @{ title = 'New Post'; text = '<p>Hello</p>'; categoryId = 1 }
$created = $r.body | ConvertFrom-Json
Assert "status 200"      ($r.status -eq 200)
Assert "has id"          ($created.id -gt 0)
Assert "has timeStamp"   ($created.timeStamp -ne '')
Assert "category null"   ($created.category -eq $null)

$r = Invoke-Api POST /posts @{ title = 'x'; categoryId = 1 }
Assert "400 missing text" ($r.status -eq 400)

$r = Invoke-Api POST /posts @{ title = 'x'; text = 'x'; categoryId = 999 }
Assert "400 bad category" ($r.status -eq 400)

Write-Host "`nPUT /posts"
$r = Invoke-Api PUT /posts @{ id = $created.id; title = 'Updated'; text = '<p>New</p>'; categoryId = 2 }
$updated = $r.body | ConvertFrom-Json
Assert "status 200"       ($r.status -eq 200)
Assert "title updated"    ($updated.title -eq 'Updated')
Assert "timestamp kept"   ($updated.timeStamp -eq $created.timeStamp)
Assert "category null"    ($updated.category -eq $null)

$r = Invoke-Api PUT /posts @{ id = 9999; title = 'x'; text = 'x'; categoryId = 1 }
Assert "404 unknown"      ($r.status -eq 404)

Write-Host "`nDELETE /posts/:id"
$r = Invoke-Api DELETE "/posts/$($created.id)"
Assert "status 200"       ($r.status -eq 200)

$r = Invoke-Api GET "/posts/$($created.id)"
Assert "post gone"        ($r.status -eq 404)

$r = Invoke-Api DELETE /posts/9999
Assert "404 unknown"      ($r.status -eq 404)

Write-Host "`nDELETE /posts (all)"
$r = Invoke-Api DELETE /posts
Assert "status 200"       ($r.status -eq 200)

$r = Invoke-Api GET /posts
$remaining = $r.body | ConvertFrom-Json
Assert "all deleted"      ($remaining.Count -eq 0)

Write-Host "`n$($script:failed) failures`n"

$server | Stop-Process -Force
if (Test-Path data.json) { Remove-Item data.json }
exit $script:failed
