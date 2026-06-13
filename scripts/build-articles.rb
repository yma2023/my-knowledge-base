#!/usr/bin/env ruby
# frozen_string_literal: true

require "date"
require "json"
require "yaml"

root = File.expand_path("..", __dir__)
articles_dir = File.join(root, "articles")

articles = Dir.glob(File.join(articles_dir, "*.md")).filter_map do |path|
  source = File.read(path)
  metadata_source =
    source.match(/\A---\s*\n(.*?)\n---\s*\n/m)&.[](1) ||
    source.match(/\A<!--\s*\n(.*?)\n-->\s*\n/m)&.[](1)
  metadata = metadata_source ? YAML.safe_load(metadata_source, permitted_classes: [Date], aliases: false) : {}
  slug = File.basename(path, ".md")

  {
    title: metadata.fetch("title", slug.tr("-", " ")),
    date: metadata.fetch("date", ""),
    category: metadata.fetch("category", "メモ"),
    summary: metadata.fetch("summary", ""),
    slug: slug,
    path: "articles/#{slug}.md"
  }
end

articles.sort_by! { |article| [article[:date].to_s, article[:slug]] }
articles.reverse!

File.write(
  File.join(articles_dir, "index.json"),
  "#{JSON.pretty_generate(articles)}\n"
)
