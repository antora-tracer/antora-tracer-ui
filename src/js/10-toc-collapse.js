;(function () {
  'use strict'

  var savedWidth = 0 // user-set article width in px, 0 = use the theme default

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init)
  } else {
    init()
  }

  function init () {
    var sidebar = document.querySelector('aside.toc.sidebar')
    if (!sidebar) return
    if (window.innerWidth < 1024) return // sidebar TOC is desktop-only

    var doc = document.querySelector('article.doc')

    var btn = document.createElement('button')
    btn.className = 'toc-collapse-btn'
    btn.setAttribute('aria-label', 'Collapse table of contents')
    btn.setAttribute('aria-expanded', 'true')
    btn.setAttribute('type', 'button')
    btn.innerHTML =
      '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">' +
      '<path d="M9.34319 7.70711L5.10055 11.9497M5.10055 11.9497L9.34319 16.1924' +
      'M5.10055 11.9497H15" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>' +
      '<path d="M19 8V17" stroke="currentColor" stroke-width="1.5" ' +
      'stroke-linecap="round" stroke-linejoin="round"/></svg>'

    // runs after 02-on-this-page.js, which has already built the <h3> title
    var tocTitle = sidebar.querySelector('.toc-menu h3')
    if (!tocTitle) return
    tocTitle.appendChild(btn)

    btn.addEventListener('click', function () {
      applyState(!sidebar.classList.contains('collapsed'))
    })

    btn.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        btn.click()
      }
    })

    // resize handle on the sidebar's left edge, i.e. the border between the article and the TOC
    var handle = document.createElement('div')
    handle.className = 'toc-resize-handle'
    handle.setAttribute('role', 'separator')
    handle.setAttribute('aria-orientation', 'vertical')
    handle.setAttribute('aria-label', 'Resize article width')
    sidebar.appendChild(handle)

    var startX, startContentWidth

    // the article may be widened past the readable default, but never below a usable column
    function clamp (width) {
      return Math.max(400, Math.min(Math.round(window.innerWidth), width))
    }

    // storage access throws in Firefox when cookies/site data are blocked
    function readStoredWidth () {
      try {
        return parseInt(window.localStorage.getItem('content-width'), 10) || 0
      } catch (e) {
        return 0
      }
    }

    function storeWidth (width) {
      try {
        window.localStorage.setItem('content-width', width)
      } catch (e) {}
    }

    function setContentWidth (width) {
      if (doc) doc.style.maxWidth = width ? width + 'px' : ''
    }

    var stored = readStoredWidth()
    savedWidth = stored ? clamp(stored) : 0 // 0 keeps the theme default
    setContentWidth(savedWidth)

    handle.addEventListener('pointerdown', function (e) {
      if (e.button || !doc) return
      e.preventDefault()
      startX = e.clientX
      startContentWidth = savedWidth || Math.round(doc.getBoundingClientRect().width)
      document.body.classList.add('toc-resizing')
      // listen on document so the drag keeps working once the pointer leaves the 6px handle
      document.addEventListener('pointermove', onResize)
      document.addEventListener('pointerup', endResize)
      document.addEventListener('pointercancel', endResize)
    })

    function onResize (e) {
      savedWidth = clamp(startContentWidth + (e.clientX - startX))
      setContentWidth(savedWidth)
    }

    function endResize () {
      if (startX == null) return
      startX = null
      document.body.classList.remove('toc-resizing')
      document.removeEventListener('pointermove', onResize)
      document.removeEventListener('pointerup', endResize)
      document.removeEventListener('pointercancel', endResize)
      storeWidth(savedWidth)
    }
  }

  function applyState (collapsed) {
    var sidebar = document.querySelector('aside.toc.sidebar')
    var btn = sidebar.querySelector('.toc-collapse-btn')
    sidebar.classList.toggle('collapsed', collapsed)
    btn.setAttribute('aria-expanded', (!collapsed).toString())
    btn.setAttribute('aria-label', collapsed ? 'Expand table of contents' : 'Collapse table of contents')
  }
})()
