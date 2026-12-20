#include "health_codec_manus/wire.hpp"
#include <charconv>
#include <cmath>
#include <cstdlib>
#include <set>
namespace health_codec_manus {
namespace {
const Value::Object &object(const Value &v) {
  auto p = std::get_if<Value::Object>(&v.data);
  if (!p)
    throw Error("format");
  return *p;
}
const Value::Array &array(const Value &v) {
  auto p = std::get_if<Value::Array>(&v.data);
  if (!p)
    throw Error("format");
  return *p;
}
const Value &field(const Value &v, const char *key) {
  for (const auto &p : object(v))
    if (p.first == key)
      return p.second;
  throw Error("format");
}
const std::string &string(const Value &v) {
  auto p = std::get_if<std::string>(&v.data);
  if (!p)
    throw Error("format");
  return *p;
}
std::int64_t integer(const Value &v) {
  auto p = std::get_if<std::int64_t>(&v.data);
  if (!p)
    throw Error("format");
  return *p;
}
void keys(const Value &v, std::initializer_list<const char *> allowed) {
  for (const auto &p : object(v)) {
    bool found = false;
    for (auto k : allowed)
      found = found || p.first == k;
    if (!found)
      throw Error("format");
  }
}
class Json {
  const std::string &s;
  std::size_t at = 0, count = 0, maxValues;
  void space() {
    while (at < s.size() &&
           (s[at] == ' ' || s[at] == '\n' || s[at] == '\r' || s[at] == '\t'))
      ++at;
  }
  char take() {
    if (at == s.size())
      throw Error("format");
    return s[at++];
  }
  void expect(char c) {
    if (take() != c)
      throw Error("format");
  }
  unsigned hex() {
    unsigned n = 0;
    for (int i = 0; i < 4; ++i) {
      auto c = take();
      n = n * 16;
      if (c >= '0' && c <= '9')
        n += c - '0';
      else if (c >= 'a' && c <= 'f')
        n += c - 'a' + 10;
      else if (c >= 'A' && c <= 'F')
        n += c - 'A' + 10;
      else
        throw Error("format");
    }
    return n;
  }
  static void utf8(std::string &out, unsigned c) {
    if (c < 128)
      out.push_back(static_cast<char>(c));
    else if (c < 2048) {
      out.push_back(static_cast<char>(0xc0 | (c >> 6)));
      out.push_back(static_cast<char>(0x80 | (c & 63)));
    } else if (c < 65536) {
      out.push_back(static_cast<char>(0xe0 | (c >> 12)));
      out.push_back(static_cast<char>(0x80 | ((c >> 6) & 63)));
      out.push_back(static_cast<char>(0x80 | (c & 63)));
    } else {
      out.push_back(static_cast<char>(0xf0 | (c >> 18)));
      out.push_back(static_cast<char>(0x80 | ((c >> 12) & 63)));
      out.push_back(static_cast<char>(0x80 | ((c >> 6) & 63)));
      out.push_back(static_cast<char>(0x80 | (c & 63)));
    }
  }
  std::string text() {
    expect('"');
    std::string out;
    for (;;) {
      auto c = take();
      if (c == '"')
        break;
      if (static_cast<unsigned char>(c) < 32)
        throw Error("format");
      if (c != '\\') {
        out.push_back(c);
        continue;
      }
      switch (take()) {
      case '"':
        out.push_back('"');
        break;
      case '\\':
        out.push_back('\\');
        break;
      case '/':
        out.push_back('/');
        break;
      case 'b':
        out.push_back('\b');
        break;
      case 'f':
        out.push_back('\f');
        break;
      case 'n':
        out.push_back('\n');
        break;
      case 'r':
        out.push_back('\r');
        break;
      case 't':
        out.push_back('\t');
        break;
      case 'u': {
        unsigned v = hex();
        if (v >= 0xd800 && v <= 0xdbff) {
          expect('\\');
          expect('u');
          auto low = hex();
          if (low < 0xdc00 || low > 0xdfff)
            throw Error("format");
          v = 65536 + ((v - 0xd800) << 10) + (low - 0xdc00);
        } else if (v >= 0xdc00 && v <= 0xdfff)
          throw Error("format");
        utf8(out, v);
        break;
      }
      default:
        throw Error("format");
      }
    }
    if (!validUtf8(out.data(), out.size()))
      throw Error("format");
    return out;
  }
  Value value(std::size_t depth) {
    if (depth > 64 || ++count > maxValues)
      throw Error("capacity");
    space();
    if (at == s.size())
      throw Error("format");
    char c = s[at];
    if (c == '"')
      return Value(text());
    if (c == '{' || c == '[') {
      ++at;
      space();
      const char end = c == '{' ? '}' : ']';
      Value::Array a;
      Value::Object o;
      std::set<std::string> seen;
      if (at < s.size() && s[at] == end) {
        ++at;
        return c == '{' ? Value(std::move(o)) : Value(std::move(a));
      }
      for (;;) {
        space();
        if (c == '{') {
          auto k = text();
          if (!seen.insert(k).second)
            throw Error("format");
          space();
          expect(':');
          o.emplace_back(std::move(k), value(depth + 1));
        } else
          a.push_back(value(depth + 1));
        space();
        char next = take();
        if (next == end)
          break;
        if (next != ',')
          throw Error("format");
      }
      return c == '{' ? Value(std::move(o)) : Value(std::move(a));
    }
    for (const auto &literal :
         {std::string("null"), std::string("true"), std::string("false")})
      if (s.compare(at, literal.size(), literal) == 0) {
        at += literal.size();
        return literal == "null" ? Value{} : Value(literal == "true");
      }
    const auto begin = at;
    if (c == '-')
      ++at;
    if (at == s.size())
      throw Error("format");
    if (s[at] == '0')
      ++at;
    else {
      if (s[at] < '1' || s[at] > '9')
        throw Error("format");
      while (at < s.size() && s[at] >= '0' && s[at] <= '9')
        ++at;
    }
    bool real = false;
    if (at < s.size() && s[at] == '.') {
      real = true;
      ++at;
      auto b = at;
      while (at < s.size() && s[at] >= '0' && s[at] <= '9')
        ++at;
      if (b == at)
        throw Error("format");
    }
    if (at < s.size() && (s[at] == 'e' || s[at] == 'E')) {
      real = true;
      ++at;
      if (at < s.size() && (s[at] == '+' || s[at] == '-'))
        ++at;
      auto b = at;
      while (at < s.size() && s[at] >= '0' && s[at] <= '9')
        ++at;
      if (b == at)
        throw Error("format");
    }
    if (!real) {
      std::int64_t n;
      auto result = std::from_chars(s.data() + begin, s.data() + at, n);
      if (result.ec != std::errc{} || result.ptr != s.data() + at)
        throw Error("format");
      return Value(n);
    }
    double n;
    auto result = std::from_chars(s.data() + begin, s.data() + at, n);
    if (result.ec != std::errc{} || result.ptr != s.data() + at ||
        !std::isfinite(n))
      throw Error("format");
    return Value(n);
  }

public:
  Json(const std::string &input, std::size_t max) : s(input), maxValues(max) {}
  Value read() {
    auto v = value(0);
    space();
    if (at != s.size())
      throw Error("format");
    return v;
  }
};
} // namespace
Value decodeHealthWireRequest(const std::string &text, WireLimits limits) {
  if (!limits.maxBytes || limits.maxBytes > 1048576 || !limits.maxNodes ||
      limits.maxNodes > 4096 || !limits.maxDepth || limits.maxDepth > 64)
    throw Error("input");
  if (text.size() > limits.maxBytes)
    throw Error("capacity");
  auto document = Json(text, limits.maxNodes * 16).read();
  keys(document, {"version", "root", "nodes"});
  if (integer(field(document, "version")) != 1)
    throw Error("format");
  const auto &nodes = array(field(document, "nodes"));
  if (nodes.size() > limits.maxNodes)
    throw Error("capacity");
  for (const auto &node : nodes) {
    const auto &type = string(field(node, "t"));
    if (type == "object") {
      keys(node, {"t", "p", "v"});
      auto p = integer(field(node, "p"));
      if (p != 0 && p != 1)
        throw Error("format");
    } else if (type == "array")
      keys(node, {"t", "v"});
    else
      throw Error("unsupported");
    (void)array(field(node, "v"));
  }
  Budget budget{limits.maxBytes, limits.maxNodes * 16};
  std::set<std::size_t> active;
  std::function<Value(const Value &, std::size_t)> atom =
      [&](const Value &a, std::size_t depth) -> Value {
    if (depth > limits.maxDepth)
      throw Error("capacity");
    budget.charge();
    if (auto s = std::get_if<std::string>(&a.data)) {
      budget.charge(0, s->size());
      return Value(*s);
    }
    if (!std::holds_alternative<Value::Object>(a.data)) {
      if (std::holds_alternative<Value::Array>(a.data))
        throw Error("format");
      return a;
    }
    const auto &o = object(a);
    if (o.size() == 1 && o[0].first == "r") {
      auto id = integer(o[0].second);
      if (id < 0 || static_cast<std::size_t>(id) >= nodes.size() ||
          !active.insert(static_cast<std::size_t>(id)).second)
        throw Error("format");
      const auto &node = nodes[static_cast<std::size_t>(id)];
      Value result;
      if (string(field(node, "t")) == "array") {
        Value::Array rows;
        for (const auto &x : array(field(node, "v")))
          rows.push_back(atom(x, depth + 1));
        result = Value(std::move(rows));
      } else {
        Value::Object rows;
        std::set<std::string> seen;
        for (const auto &entry : array(field(node, "v"))) {
          const auto &p = array(entry);
          if (p.size() != 2)
            throw Error("format");
          auto k = string(p[0]);
          if (!seen.insert(k).second)
            throw Error("format");
          budget.charge(0, k.size());
          rows.emplace_back(std::move(k), atom(p[1], depth + 1));
        }
        result = Value(std::move(rows));
      }
      active.erase(static_cast<std::size_t>(id));
      return result;
    }
    keys(a, {"s", "v"});
    if (string(field(a, "s")) == "bigint") {
      const auto &s = string(field(a, "v"));
      if (s.empty() || s.size() > 20 || (s.size() > 1 && s[0] == '0'))
        throw Error("format");
      for (auto c : s)
        if (c < '0' || c > '9')
          throw Error("format");
      std::uint64_t n;
      auto r = std::from_chars(s.data(), s.data() + s.size(), n);
      if (r.ec != std::errc{} || r.ptr != s.data() + s.size())
        throw Error("format");
      return Value(n);
    }
    if (string(field(a, "s")) == "number" && string(field(a, "v")) == "-0")
      return Value(-0.0);
    throw Error("unsupported");
  };
  return atom(field(document, "root"), 0);
}
} // namespace health_codec_manus
