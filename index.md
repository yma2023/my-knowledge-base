---
layout: default
title: Investment
category: investment
---

# Investment

投資判断の前提、ルール、見直し条件を蓄積するカテゴリです。

## 記事

{% assign investment_notes = site.pages | where: "category", "investment" | where: "type", "note" | sort: "order" %}
{% for note in investment_notes %}
- [{{ note.title }}]({{ note.url | relative_url }})
{% endfor %}

## テンプレート

- [投資メモテンプレート]({{ '/investment/template/' | relative_url }})
