# Troubleshooting Guide

## Summary

Common issues encountered when running LoL Overlay and their solutions. Organized by symptom, with diagnostic steps and resolution paths. Most issues resolve quickly with proper diagnosis of the proxy connection, browser cache, or configuration state.

---

## Quick Diagnostic Checklist

Before diving into specific issues, verify these fundamentals:

```bash
# 1. Is Riot Client running?
Get-Process | Select-String "RiotClientServices"

# 2. Is proxy listening?
netstat -ano | findstr :8888

# 3. Can we connect to proxy?
curl http://127.0.0.1:8888/allgamedata

# 4. Can proxy connect to Riot Client?
# (Check Flask logs in terminal)

# 5. Is browser console clean? (F12 in overlay)
# No red errors = good sign
```

---

## Category 1: Connection Issues

### Problem: "Cannot Connect to Riot Client"

**Symptoms**:
- All overlays show loading spinner indefinitely
- Browser console shows: `{"ok": false, "error": "Connection refused"}`
- Proxy logs: `Connection refused (127.0.0.1:2999)`

**Root Causes**:
1. Riot Client not running
2. Port 2999 blocked or in use
3. SSL/TLS certificate issue
4. Network interface unavailable

**Diagnostic Steps**:

```bash
# Step 1: Verify Riot Client is running
Get-Process | Select-String "RiotClient"
# Should show: RiotClientServices.exe

# Step 2: Verify port 2999 is listening
netstat -ano | findstr :2999
# Should show: LISTENING on 127.0.0.1:2999

# Step 3: Test manual HTTPS connection
python -c "
import requests
requests.packages.urllib3.disable_warnings()
r = requests.get('https://127.0.0.1:2999/liveclientdata/allgamedata', verify=False)
print(r.status_code, r.json())
"
# Should return 200 and game data

# Step 4: Check proxy is listening
netstat -ano | findstr :8888
# Should show: LISTENING on 127.0.0.1:8888
```

**Solutions**:

1. **Start Riot Client**:
   - Launch League of Legends normally
   - Wait for Riot Client splash screen
   - Proxy should auto-connect within 2 seconds

2. **Clear Port Conflict**:
   ```bash
   # Find process using port 8888
   netstat -ano | findstr :8888
   # Kill it
   taskkill /PID <PID> /F
   # Restart LoL Overlay
   ```

3. **Restart Proxy**:
   ```bash
   # Close all overlay windows
   # Close LoLAPIGet.exe from taskbar
   # Restart LoLAPIGet.exe
   # Open overlays in browser again
   ```

4. **Check Network Interfaces**:
   ```bash
   # Verify 127.0.0.1 (loopback) is available
   ipconfig
   # Should show loopback adapter
   ```

---

### Problem: "Connection Timeout"

**Symptoms**:
- Some requests timeout (most recent 1-2 seconds)
- Browser console shows: `{"ok": false, "error": "Connection timeout"}`
- Overlays update inconsistently
- One overlay works, others fail

**Root Causes**:
1. Network latency spike
2. Riot Client API slow to respond
3. Timeout value too low (default 300ms)
4. High system load

**Diagnostic Steps**:

```bash
# Check network latency
ping 127.0.0.1
# Should be <1ms for loopback

# Check system CPU/memory
Get-Process -Name "python.exe" | Select-Object CPU,Memory
# If >50% CPU or >500MB memory: system overloaded

# Check Flask logs for slow responses
# Terminal running LoLAPIGet.exe should show timing
# "GET /allgamedata - 0.025s" = 25ms (good)
# "GET /allgamedata - 0.5s" = 500ms (timeout likely)
```

**Solutions**:

1. **Increase Timeout** (temporary):
   ```ini
   # settings.ini
   [settings]
   network_timeout = 500  # Increase from 300ms
   ```

2. **Close Unnecessary Programs**:
   - Close Firefox/Chrome tabs
   - Close heavy applications
   - Restart system if CPU high

3. **Reduce Polling Frequency**:
   ```ini
   [settings]
   polling_interval = 2000  # Poll every 2 seconds instead of 1
   ```

4. **Restart Riot Client & Proxy**:
   - Sometimes Riot Client API becomes sluggish
   - Restart both and try again

---

## Category 2: Data Display Issues

### Problem: "Overlay Blank or Data Not Showing"

**Symptoms**:
- Browser window loads but shows nothing
- Or shows "Loading..." forever
- Or shows error message: "Game Not Started"

**Root Causes**:
1. Game not in-progress
2. HTML/CSS not loading
3. JavaScript error
4. Data format mismatch

**Diagnostic Steps**:

```bash
# Step 1: Check if game is running
# In Riot Client, check GameFlow state

# Step 2: Open browser console (F12)
# Look for red error messages

# Step 3: Check network tab (F12)
# 1. Look at /allgamedata request
# 2. Response should be: {"ok": true, "data": {...}}
# 3. Status should be: 200

# Step 4: Check if HTML renders
# Right-click > Inspect Element
# Should see HTML structure, not blank
```

**Solutions**:

1. **Start/Join a Game**:
   - Game needs to be in progress for data
   - Queue up and play a game
   - Overlay will auto-populate when game starts

2. **Clear Browser Cache**:
   ```bash
   # Chrome: Ctrl+Shift+Delete
   # Firefox: Ctrl+Shift+Delete
   # Edge: Ctrl+Shift+Delete
   
   # Or manual cache clear
   rm -r json/cache/  # Clear local JSON cache
   ```

3. **Check Browser Console** (F12):
   ```javascript
   // If you see errors like:
   // "Uncaught TypeError: Cannot read property 'x' of undefined"
   // → JavaScript error in overlay code
   
   // Reload overlay
   // If error persists, check network response
   ```

4. **Verify API Response**:
   ```bash
   # In browser console
   fetch('http://127.0.0.1:8888/allgamedata')
     .then(r => r.json())
     .then(data => console.log(data))
   
   # Should show:
   # {ok: true, data: {gameStarted: true, ...}}
   ```

---

### Problem: "Data Outdated or Frozen"

**Symptoms**:
- Overlay shows data from 10+ seconds ago
- Gold chart doesn't update
- Player stats never change
- Real-time updates stopped

**Root Causes**:
1. Polling stopped (JavaScript error)
2. API connection lost but not recovered
3. Cache invalidation failed
4. Browser tab not focused

**Diagnostic Steps**:

```bash
# Step 1: Check browser console
# Look for JavaScript errors

# Step 2: Check network activity (F12 Network tab)
# Should see /allgamedata requests every 1 second
# If not: polling stopped

# Step 3: Verify API still responds
curl http://127.0.0.1:8888/allgamedata
# Should return fresh data with current timestamp

# Step 4: Check if game still running
# In-game overlay only updates during active game
```

**Solutions**:

1. **Reload Overlay**:
   ```bash
   # F5 or Ctrl+R in browser
   # This restarts polling loop
   ```

2. **Check Polling Loop**:
   ```javascript
   // In browser console, verify polling is running
   poller.state  // Should have recent timestamp
   
   // If undefined, polling not started
   // Check for JavaScript errors (F12)
   ```

3. **Restart Proxy if API Stalled**:
   ```bash
   # Close all overlays
   # Close LoLAPIGet.exe
   # Restart LoLAPIGet.exe
   # Reopen overlays
   ```

4. **For Frozen Charts**:
   - Charts need data points to draw lines
   - Wait 5+ seconds of live game for data to accumulate
   - If still frozen, reload overlay

---

### Problem: "Wrong Language Displayed"

**Symptoms**:
- Settings show `language = ja_JP` but UI shows English
- Champion names in wrong language
- Item names in wrong language

**Root Causes**:
1. JSON cache not cleared after language change
2. Browser cache not cleared
3. Data Dragon fetch failed
4. Configuration not saved

**Diagnostic Steps**:

```bash
# Step 1: Verify settings.ini has correct language
cat settings.ini | findstr "language"
# Should show: language = ja_JP

# Step 2: Check JSON cache directory
dir cache/json/
# Should have subdirectory for current language (ja_JP/)

# Step 3: Check browser cache
# F12 > Application > LocalStorage > http://127.0.0.1:8888
# Should show correct language value

# Step 4: Check Data Dragon fetch
# Proxy logs should show /ddragon requests in correct language
```

**Solutions**:

1. **Clear All Caches**:
   ```bash
   # Clear local JSON cache
   rm -r cache/json/
   
   # Clear browser cache
   # F12 > Application > Clear Site Data
   
   # Clear localStorage
   # F12 Console:
   localStorage.clear()
   ```

2. **Restart Proxy & Reload Overlays**:
   ```bash
   # Close all overlays
   # Close LoLAPIGet.exe
   # Restart LoLAPIGet.exe
   # Reopen overlays
   # F5 to reload
   ```

3. **Verify Settings Saved**:
   ```bash
   # In Settings UI (http://127.0.0.1:8888/settings)
   # Select language
   # Click Save
   # Check settings.ini for confirmation
   ```

---

## Category 3: Performance Issues

### Problem: "Overlay Stuttering or Lag"

**Symptoms**:
- Overlay updates jerky/not smooth
- High CPU usage by browser
- 30 FPS instead of 60 FPS
- Keyboard input delayed

**Root Causes**:
1. Polling interval too low (100ms)
2. Large DOM trees re-rendering
3. Browser performance issue
4. GPU acceleration disabled

**Diagnostic Steps**:

```bash
# Check polling interval
grep polling_interval settings.ini
# If <500ms: too frequent

# Check browser performance (F12)
# 1. Performance tab > Record
# 2. Wait 5 seconds
# 3. Stop recording
# 4. Look at frame rate (should be 60 FPS)
# 5. Look for long yellow/red bars (slow JS)

# Check CPU usage
Get-Process -Name "python.exe" | Select-Object CPU
# If >50%: proxy overloaded
```

**Solutions**:

1. **Increase Polling Interval**:
   ```ini
   [settings]
   polling_interval = 1000  # 1 second (default is good)
   polling_interval = 2000  # 2 seconds (slower)
   ```

2. **Optimize Browser Performance**:
   - Close other browser tabs
   - Disable browser extensions
   - Use Chromium-based browser (better performance)

3. **Enable Hardware Acceleration**:
   - Chrome: Settings > System > Toggle "Use hardware acceleration"
   - Firefox: about:config > gfx.webrender.enabled = true

4. **Reduce Asset Quality**:
   ```ini
   [settings]
   asset_quality = low  # 256x256 instead of 512x512
   ```

---

### Problem: "High Memory Usage"

**Symptoms**:
- Browser uses 1 GB+ RAM
- Python process uses 500+ MB
- System becomes sluggish
- Out of memory error

**Root Causes**:
1. Cache not cleaned (old JSON/images)
2. Polling loop memory leak
3. Too many browser tabs open
4. Large assets not being garbage collected

**Diagnostic Steps**:

```bash
# Check process memory usage
Get-Process | Select-Object Name, Memory | Sort-Object Memory -Descending

# Check cache size
Get-ChildItem -Path "cache\" -Recurse | Measure-Object -Sum Length
# If >100 MB: too large

# Check if garbage collection running
# F12 > Memory tab > Take snapshot
# Look for detached DOM nodes or uncollected objects
```

**Solutions**:

1. **Clear Cache**:
   ```bash
   # Manually clear
   rm -r cache/json/
   rm -r cache/images/
   
   # Proxy will recreate on next request
   ```

2. **Restart Proxy & Browser**:
   ```bash
   # Closes all running processes
   # Clears memory completely
   ```

3. **Reduce Max Cache Items**:
   ```ini
   [performance]
   max_cache_items = 500  # Reduce from 1000
   ```

4. **Close Unnecessary Overlays**:
   - Each overlay uses memory
   - Close overlays you don't need

---

## Category 4: Configuration Issues

### Problem: "Settings Not Saving"

**Symptoms**:
- Change setting and click Save
- Reload overlay → setting reverted
- Or setting says "Saved" but doesn't work

**Root Causes**:
1. File permissions issue (read-only)
2. settings.ini in wrong location
3. Browser cache conflict
4. Configuration validation error

**Diagnostic Steps**:

```bash
# Step 1: Check file permissions
# Try opening settings.ini in editor
# If read-only: permission issue

# Step 2: Check file location
# Should be in directory with LoLAPIGet.exe
dir settings.ini
dir %APPDATA%\LoL-Overlay\settings.ini

# Step 3: Check settings.ini syntax
# Open with text editor
# Look for missing section brackets, invalid values

# Step 4: Check API response
curl -X POST http://127.0.0.1:8888/api/config/language \
  -H "Content-Type: application/json" \
  -d '{"language":"en_US"}'
# Should return 200 and confirm
```

**Solutions**:

1. **Fix File Permissions**:
   ```bash
   # Windows: Grant full permissions
   icacls settings.ini /grant %USERNAME%:F
   
   # Linux/macOS
   chmod 644 settings.ini
   ```

2. **Place settings.ini in Correct Location**:
   ```bash
   # Windows: Same directory as LoLAPIGet.exe
   # Or in %APPDATA%\LoL-Overlay\
   
   # Linux: ~/.config/LoL-Overlay/
   # macOS: ~/Library/Application Support/LoL-Overlay/
   ```

3. **Validate settings.ini Syntax**:
   ```python
   import configparser
   config = configparser.ConfigParser()
   config.read('settings.ini')
   # If error: syntax issue in file
   ```

4. **Clear Browser LocalStorage**:
   ```javascript
   // F12 Console
   localStorage.clear()
   location.reload()
   ```

---

### Problem: "Overlay Won't Start"

**Symptoms**:
- Error opening overlay HTML in browser
- 404 Not Found
- Cannot load page
- Path not found error

**Root Causes**:
1. HTML file missing or deleted
2. Overlay path incorrect
3. Proxy not running
4. File extension wrong (.htm vs .html)

**Diagnostic Steps**:

```bash
# Check if HTML file exists
dir html\LoL_TopBar_Overlay.html
# If not found: file deleted or wrong path

# Check if proxy running
netstat -ano | findstr :8888
# Should show LISTENING

# Try accessing proxy
curl http://127.0.0.1:8888/
# Should return 200 (not 404)

# Check browser address bar
# Should be: http://127.0.0.1:8888/html/LoL_TopBar_Overlay.html
# NOT: file:///C:/...
```

**Solutions**:

1. **Verify Proxy Running**:
   - Start LoLAPIGet.exe from application directory
   - Should see terminal window with logs

2. **Use Correct URL**:
   - Don't open HTML file directly from filesystem
   - Use proxy URL: `http://127.0.0.1:8888/html/LoL_TopBar_Overlay.html`

3. **Check HTML File Path**:
   ```bash
   # Verify file exists and readable
   ls -l html/LoL_TopBar_Overlay.html
   
   # If deleted: restore from backup
   # Or reinstall application
   ```

---

## Category 5: Riot Client Issues

### Problem: "Riot Client Crashes When Overlay Connected"

**Symptoms**:
- Overlay works fine
- Riot Client crashes with no warning
- Event logs show "Live Client Data API error"
- Multiple clients can't run

**Root Causes**:
1. Port 2999 conflict (multiple clients trying to listen)
2. SSL/TLS certificate corruption
3. Incompatible Riot Client version
4. Memory leak in Live Client Data API

**Diagnostic Steps**:

```bash
# Check if multiple Riot processes running
Get-Process | Select-String "RiotClient"
# Should only show 1-2 processes

# Check port 2999
netstat -ano | findstr :2999
# Should show only 1 LISTENING entry

# Check Riot Client logs
$env:APPDATA\Riot Games\Riot Client\Logs\
# Look for error messages about port or certificate

# Try running without overlay
# Close all overlays
# Start League client
# If still crashes: Riot Client issue, not overlay
```

**Solutions**:

1. **Kill Zombie Riot Processes**:
   ```bash
   # Find all Riot processes
   Get-Process | Where-Object {$_.Name -like '*Riot*'}
   
   # Kill any extra ones
   taskkill /IM RiotClientServices.exe /F
   
   # Restart Riot Client fresh
   ```

2. **Clear Riot Client Cache**:
   ```bash
   # Close Riot Client
   rm -r %APPDATA%\Riot Games\Riot Client\Cache\
   # Restart Riot Client
   ```

3. **Verify Riot Client Version**:
   - Update League of Legends to latest version
   - If outdated: might have compatibility issue

4. **Change Overlay Port**:
   ```ini
   [settings]
   proxy_port = 9999  # Try different port
   ```

---

## Category 6: Browser-Specific Issues

### Chrome: "DevTools Paused"

**Symptoms**:
- Overlay stops updating
- F12 console shows pause icon
- Says "DevTools paused on exception"

**Solution**:
```javascript
// F12 Console
// Click the pause icon in Sources tab (or press F8)
// Or disable "Pause on exceptions":
// F12 > Sources > Pause on exceptions (blue icon)
```

---

### Firefox: "CORS Error"

**Symptoms**:
- Error: "Cross-Origin Request Blocked"
- Network tab shows request to wrong origin

**Solution**:
```javascript
// Should not happen with proxy on 127.0.0.1
// But if it does:
// 1. Verify URL is http://127.0.0.1:8888 (not localhost)
// 2. Clear browser cache (Ctrl+Shift+Delete)
// 3. Restart Firefox
```

---

## Critical Logs to Check

### Flask Proxy Logs

**Terminal running LoLAPIGet.exe shows**:

```
[2024-01-15 10:30:45] INFO: Proxy started on 127.0.0.1:8888
[2024-01-15 10:30:46] INFO: Connected to Riot Client at 127.0.0.1:2999
[2024-01-15 10:30:47] GET /allgamedata - 200 (0.025s)
[2024-01-15 10:30:48] GET /ddragon/champion/Ahri.json - 200 (0.015s)
[2024-01-15 10:31:00] ERROR: Connection timeout (exceeded 0.3s)
[2024-01-15 10:31:01] WARNING: Reconnecting to Riot Client...
[2024-01-15 10:31:02] INFO: Reconnected successfully
```

**What to look for**:
- ERROR messages: failures
- WARNING messages: recovery attempts
- Response times: should be <100ms (normal), >300ms (timeout)

---

### Browser Console (F12)

**Expected**:
```javascript
GET http://127.0.0.1:8888/allgamedata 200
GET http://127.0.0.1:8888/playerlist 200
// etc.
```

**Problems**:
```javascript
GET http://127.0.0.1:8888/allgamedata 0 (Connection refused)
Uncaught TypeError: Cannot read property 'x' of undefined
// CORS error messages
```

---

## Related Documentation

- **[flask-proxy-design.md](flask-proxy-design.md)** - Proxy troubleshooting
- **[configuration-management.md](configuration-management.md)** - Configuration issues
- **[architecture-overview.md](architecture-overview.md)** - System overview
- **[docs/利用ガイド.md](../docs/利用ガイド.md)** - User guide

---

**Version**: 1.0  
**Last Updated**: 2024-12-08  
**Scope**: LoL Overlay troubleshooting
