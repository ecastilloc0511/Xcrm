<?php

namespace App\Core\Controllers;

use App\Core\Requests\SendWidgetMessageRequest;
use App\Core\Services\WebWidgetService;
use App\Http\Controllers\Controller;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

class PublicWidgetController extends Controller
{
    public function __construct(
        protected WebWidgetService $widgetService
    ) {}

    public function config(Request $request, string $widgetKey): JsonResponse
    {
        $origin = $request->header('Origin') ?: $request->header('Referer');
        $config = $this->widgetService->getPublicConfig($widgetKey, $origin);

        return response()->json([
            'success' => true,
            'data' => $config,
        ]);
    }

    public function init(Request $request, string $widgetKey): JsonResponse
    {
        $origin = $request->header('Origin') ?: $request->header('Referer');
        $sessionToken = $request->input('session_token');
        $ip = $request->ip();

        $session = $this->widgetService->initSession($widgetKey, $sessionToken, $origin, $ip);

        return response()->json([
            'success' => true,
            'data' => $session,
        ]);
    }

    public function message(SendWidgetMessageRequest $request, string $widgetKey): JsonResponse
    {
        $sessionToken = $request->validated('session_token');
        $message = $request->validated('message');
        $name = $request->validated('visitor_name');
        $email = $request->validated('visitor_email');
        $phone = $request->validated('visitor_phone');

        $result = $this->widgetService->handleVisitorMessage(
            $widgetKey,
            $sessionToken,
            $message,
            $name,
            $email,
            $phone,
            $request->header('Origin') ?: $request->header('Referer')
        );

        return response()->json([
            'success' => true,
            'data' => $result,
        ]);
    }

    public function script(Request $request): Response
    {
        $apiUrl = url('/api/v1/public/widget');

        $js = <<<JAVASCRIPT
(function() {
  'use strict';

  var scriptTag = document.currentScript || (function() {
    var scripts = document.getElementsByTagName('script');
    return scripts[scripts.length - 1];
  })();

  var widgetKey = scriptTag ? scriptTag.getAttribute('data-widget-key') : null;
  if (!widgetKey) {
    console.warn('[XPERTS CRM Widget] data-widget-key no proporcionado.');
    return;
  }

  var API_BASE = '{$apiUrl}/' + widgetKey;
  var sessionToken = localStorage.getItem('xcrm_widget_session_' + widgetKey);

  // Crear elementos del widget
  var container = document.createElement('div');
  container.id = 'xcrm-widget-root';
  container.style.cssText = 'position:fixed;bottom:24px;right:24px;z-index:999999;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,sans-serif;';
  document.body.appendChild(container);

  var launcher = document.createElement('button');
  launcher.id = 'xcrm-widget-launcher';
  launcher.innerHTML = '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>';
  launcher.style.cssText = 'width:56px;height:56px;border-radius:28px;background:#2B7BFF;color:#fff;border:none;box-shadow:0 4px 14px rgba(0,0,0,0.2);cursor:pointer;display:flex;align-items:center;justify-content:center;transition:transform 0.2s;outline:none;';
  container.appendChild(launcher);

  var panel = document.createElement('div');
  panel.id = 'xcrm-widget-panel';
  panel.style.cssText = 'display:none;position:absolute;bottom:70px;right:0;width:360px;height:520px;background:#fff;border-radius:16px;box-shadow:0 8px 30px rgba(0,0,0,0.15);border:1px solid #e2e8f0;flex-direction:column;overflow:hidden;animation:fadeIn 0.2s;';
  panel.innerHTML = '<div id="xcrm-widget-header" style="background:#2B7BFF;color:#fff;padding:16px;display:flex;justify-content:between;align-items:center;"><h4 style="margin:0;font-size:15px;font-weight:700;">Chat en Línea</h4><button id="xcrm-widget-close" style="background:none;border:none;color:#fff;font-size:20px;cursor:pointer;margin-left:auto;">&times;</button></div><div id="xcrm-widget-messages" style="flex:1;padding:14px;overflow-y:auto;background:#f8fafc;font-size:13px;display:flex;flex-direction:column;gap:8px;"></div><div id="xcrm-widget-input-area" style="padding:10px;background:#fff;border-top:1px solid #e2e8f0;display:flex;gap:6px;"><input id="xcrm-widget-input" type="text" placeholder="Escribe un mensaje..." style="flex:1;padding:10px;border:1px solid #cbd5e1;border-radius:8px;font-size:13px;outline:none;" /><button id="xcrm-widget-send" style="background:#2B7BFF;color:#fff;border:none;border-radius:8px;padding:0 14px;cursor:pointer;font-weight:600;">&gt;</button></div>';
  container.appendChild(panel);

  var isOpen = false;
  launcher.onclick = function() {
    isOpen = !isOpen;
    panel.style.display = isOpen ? 'flex' : 'none';
    if (isOpen) initChat();
  };

  document.getElementById('xcrm-widget-close').onclick = function() {
    isOpen = false;
    panel.style.display = 'none';
  };

  function initChat(retried) {
    fetch(API_BASE + '/init', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ session_token: sessionToken })
    })
    .then(function(r) {
      if (r.status === 403 && sessionToken && !retried) {
        sessionToken = null;
        localStorage.removeItem('xcrm_widget_session_' + widgetKey);
        initChat(true);
        return {};
      }
      return r.json();
    })
    .then(function(res) {
      if (res.data && res.data.session_token) {
        sessionToken = res.data.session_token;
        localStorage.setItem('xcrm_widget_session_' + widgetKey, sessionToken);
        renderMessages(res.data.messages || []);
      }
    });
  }

  function renderMessages(msgs) {
    var box = document.getElementById('xcrm-widget-messages');
    box.innerHTML = '';
    msgs.forEach(function(m) {
      var bubble = document.createElement('div');
      var isVisitor = m.sender_type === 'visitor';
      bubble.style.cssText = 'max-width:80%;padding:8px 12px;border-radius:12px;font-size:13px;line-height:1.4;' +
        (isVisitor ? 'background:#2B7BFF;color:#fff;align-self:flex-end;' : 'background:#e2e8f0;color:#0f172a;align-self:flex-start;');
      bubble.innerText = m.message;
      box.appendChild(bubble);
    });
    box.scrollTop = box.scrollHeight;
  }

  function send() {
    var inp = document.getElementById('xcrm-widget-input');
    var val = inp.value.trim();
    if (!val || !sessionToken) return;

    inp.value = '';
    fetch(API_BASE + '/message', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ session_token: sessionToken, message: val })
    })
    .then(function(r) { return r.json(); })
    .then(function(res) {
      if (res.data) {
        var box = document.getElementById('xcrm-widget-messages');
        if (res.data.visitor_message) {
          var b1 = document.createElement('div');
          b1.style.cssText = 'max-width:80%;padding:8px 12px;border-radius:12px;font-size:13px;line-height:1.4;background:#2B7BFF;color:#fff;align-self:flex-end;';
          b1.innerText = res.data.visitor_message.message;
          box.appendChild(b1);
        }
        if (res.data.reply) {
          var b2 = document.createElement('div');
          b2.style.cssText = 'max-width:80%;padding:8px 12px;border-radius:12px;font-size:13px;line-height:1.4;background:#e2e8f0;color:#0f172a;align-self:flex-start;';
          b2.innerText = res.data.reply.message;
          box.appendChild(b2);
        }
        box.scrollTop = box.scrollHeight;
      }
    });
  }

  document.getElementById('xcrm-widget-send').onclick = send;
  document.getElementById('xcrm-widget-input').onkeypress = function(e) {
    if (e.key === 'Enter') send();
  };
})();
JAVASCRIPT;

        return response($js, 200, [
            'Content-Type' => 'application/javascript',
            'Cache-Control' => 'public, max-age=3600',
        ]);
    }
}
