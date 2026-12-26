;(function () {
  'use strict'

  function storeKey (project) {
    var host = typeof window !== 'undefined' && window.location ? window.location.host : ''
    return 'annotate:' + (project || host || 'default')
  }

  function read (project) {
    var raw = null
    try { raw = window.localStorage.getItem(storeKey(project)) } catch (e) {}
    var data
    try { data = JSON.parse(raw || 'null') } catch (e) { data = null }
    if (!data || typeof data !== 'object' || !Array.isArray(data.comments)) data = { comments: [] }
    return data
  }

  function write (project, comments) {
    var blob = JSON.stringify({ comments: comments })
    try { window.localStorage.setItem(storeKey(project), blob) } catch (e) {}
  }

  // Drop every comment for the project, writing the same empty shape
  // annotate.js uses. Returns how many were removed so the caller can report it.
  function clear (project) {
    var removed = read(project).comments.length
    write(project, [])
    return removed
  }

  function pagePath (comment, project) {
    var page = (comment && comment.page) || ''
    var prefix = project ? project + ':' : ''
    return prefix && page.indexOf(prefix) === 0 ? page.slice(prefix.length) : page
  }

  function uid () {
    if (typeof window !== 'undefined' && window.crypto && window.crypto.getRandomValues) {
      var arr = new Uint32Array(3)
      window.crypto.getRandomValues(arr)
      return 'c' + arr[0].toString(36) + arr[1].toString(36) + arr[2].toString(36)
    }
    return 'c' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10)
  }

  // Merge incoming comments into the existing set, keeping every comment on the
  // page it records (never re-homing it to the importing page). Returns a new
  // array; the input is not mutated.
  function merge (existing, incoming) {
    var seen = {}
    existing.forEach(function (c) { if (c && c.id) seen[c.id] = true })
    var out = existing.slice()
    incoming.forEach(function (c) {
      if (!c || (!c.text && !c.anchor && !c.geom)) return
      var copy = JSON.parse(JSON.stringify(c))
      if (!copy.id || seen[copy.id]) copy.id = uid()
      seen[copy.id] = true
      if (!Array.isArray(copy.replies)) copy.replies = []
      out.push(copy)
    })
    return out
  }

  function el (tag, className, text) {
    var node = document.createElement(tag)
    if (className) node.className = className
    if (text != null) node.appendChild(document.createTextNode(text))
    return node
  }

  function render (root, project, comments) {
    root.textContent = ''
    var byPage = {}
    var order = []
    comments.forEach(function (c) {
      var p = pagePath(c, project) || '(unknown page)'
      if (!byPage[p]) { byPage[p] = []; order.push(p) }
      byPage[p].push(c)
    })
    if (!order.length) {
      root.appendChild(el('p', 'comments-overview-empty', 'No comments yet.'))
      return
    }
    order.forEach(function (p) {
      var section = el('section', 'comments-overview-page')
      section.appendChild(el('h3', null, p))
      var list = el('ul', 'comments-overview-list')
      byPage[p].forEach(function (c) {
        var item = el('li', 'comments-overview-item')
        var text = (c.author || 'Anonymous') + ': ' + String(c.text || '').slice(0, 120)
        var link = el('a', null, text)
        link.href = p + '#an=' + encodeURIComponent(c.id)
        item.appendChild(link)
        list.appendChild(item)
      })
      section.appendChild(list)
      root.appendChild(section)
    })
  }

  function download (name, text) {
    var url = URL.createObjectURL(new window.Blob([text], { type: 'application/json' }))
    var a = document.createElement('a')
    a.href = url
    a.download = name
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(function () { URL.revokeObjectURL(url) }, 1000)
  }

  function exportPayload (project, comments) {
    return {
      annotate: '1.0.0',
      kind: 'annotate-export',
      scope: 'site',
      exportedAt: new Date().toISOString(),
      project: project,
      comments: comments,
    }
  }

  function init () {
    var root = document.querySelector('[data-comments-overview]')
    if (!root) return
    var config = (typeof window !== 'undefined' && window.AnnotateConfig) || {}
    var project = root.dataset.project || config.project || ''

    var bar = el('div', 'comments-overview-toolbar')
    var exportBtn = el('button', 'comments-overview-action', 'Export all comments')
    var importBtn = el('button', 'comments-overview-action', 'Import comments')
    var clearBtn = el('button', 'comments-overview-action comments-overview-danger', 'Delete all comments')
    bar.appendChild(exportBtn)
    bar.appendChild(importBtn)
    bar.appendChild(clearBtn)
    root.appendChild(bar)

    var body = el('div', 'comments-overview-body')
    root.appendChild(body)

    function reload () { render(body, project, read(project).comments) }

    exportBtn.addEventListener('click', function () {
      var name = 'annotate-site-' + new Date().toISOString().slice(0, 10) + '.json'
      download(name, JSON.stringify(exportPayload(project, read(project).comments), null, 2))
    })

    importBtn.addEventListener('click', function () {
      var input = document.createElement('input')
      input.type = 'file'
      input.accept = 'application/json,.json'
      input.addEventListener('change', function () {
        var file = input.files && input.files[0]
        if (!file) return
        var reader = new window.FileReader()
        reader.onload = function () {
          var data
          try { data = JSON.parse(reader.result) } catch (e) { return }
          var incoming = data && Array.isArray(data.comments) ? data.comments : []
          if (!incoming.length) return
          write(project, merge(read(project).comments, incoming))
          reload()
        }
        reader.readAsText(file)
      })
      input.click()
    })

    clearBtn.addEventListener('click', function () {
      var count = read(project).comments.length
      if (!count) return
      var noun = count === 1 ? 'comment' : 'comments'
      var prompt = 'Delete all ' + count + ' ' + noun + ' for this site? This cannot be undone.'
      if (typeof window.confirm === 'function' && !window.confirm(prompt)) return
      clear(project)
      reload()
    })

    reload()
  }

  var api = {
    storeKey: storeKey,
    read: read,
    write: write,
    clear: clear,
    pagePath: pagePath,
    merge: merge,
    render: render,
    exportPayload: exportPayload,
  }
  if (typeof module === 'object' && module.exports) module.exports = api
  if (typeof document !== 'undefined' && typeof window !== 'undefined') {
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init)
    else init()
  }
})()
