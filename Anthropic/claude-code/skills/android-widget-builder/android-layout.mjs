var imul_0 = Math.imul;
var isView = ArrayBuffer.isView;
var clz32 = Math.clz32;
var log10 = Math.log10;
var hypot = Math.hypot;
class CharSequence {}
class Comparable {}
class Number_0 {}
class asSequence$$inlined$Sequence$1 {
  constructor($this_asSequence) {
    this.$this_asSequence_1 = $this_asSequence;
  }
  iterator_jk1svi_k$() {
    return this.$this_asSequence_1.iterator_jk1svi_k$();
  }
}
class Companion {
  constructor() {
    Companion_instance = this;
    this.MIN_VALUE_1 = _Char___init__impl__6a9atx(0);
    this.MAX_VALUE_1 = _Char___init__impl__6a9atx(65535);
    this.MIN_HIGH_SURROGATE_1 = _Char___init__impl__6a9atx(55296);
    this.MAX_HIGH_SURROGATE_1 = _Char___init__impl__6a9atx(56319);
    this.MIN_LOW_SURROGATE_1 = _Char___init__impl__6a9atx(56320);
    this.MAX_LOW_SURROGATE_1 = _Char___init__impl__6a9atx(57343);
    this.MIN_SURROGATE_1 = _Char___init__impl__6a9atx(55296);
    this.MAX_SURROGATE_1 = _Char___init__impl__6a9atx(57343);
    this.SIZE_BYTES_1 = 2;
    this.SIZE_BITS_1 = 16;
  }
}
class Char {
  constructor(value) {
    Companion_getInstance();
    this.value_1 = value;
  }
  compareTo_t5gg65_k$(other) {
    return Char__compareTo_impl_ypi4mb(this.value_1, other);
  }
  compareTo_hpufkf_k$(other) {
    return Char__compareTo_impl_ypi4mb_0(this, other);
  }
  toString() {
    return toString(this.value_1);
  }
  equals(other) {
    return Char__equals_impl_x6719k(this.value_1, other);
  }
  hashCode() {
    return Char__hashCode_impl_otmys(this.value_1);
  }
}
class Collection {}
class KtSet {}
class KtList {}
class Entry {}
class KtMap {}
class MutableIterable {}
class Companion_0 {}
class Enum {
  constructor(name, ordinal) {
    this.name_1 = name;
    this.ordinal_1 = ordinal;
  }
  compareTo_30rs7w_k$(other) {
    return compareTo(this.ordinal_1, other.ordinal_1);
  }
  compareTo_hpufkf_k$(other) {
    return this.compareTo_30rs7w_k$(other instanceof Enum ? other : THROW_CCE());
  }
  equals(other) {
    return this === other;
  }
  hashCode() {
    return identityHashCode(this);
  }
  toString() {
    return this.name_1;
  }
}
class Companion_1 {
  constructor() {
    Companion_instance_1 = this;
    this.MIN_VALUE_1 = new Long(0, -2147483648);
    this.MAX_VALUE_1 = new Long(-1, 2147483647);
    this.SIZE_BYTES_1 = 8;
    this.SIZE_BITS_1 = 64;
  }
}
class Long extends Number_0 {
  constructor(low, high) {
    Companion_getInstance_1();
    super();
    this.low_1 = low;
    this.high_1 = high;
  }
  compareTo_222nlo_k$(other) {
    return compare(this, other);
  }
  compareTo_hpufkf_k$(other) {
    return this.compareTo_222nlo_k$(other instanceof Long ? other : THROW_CCE());
  }
  toString() {
    return toStringImpl(this, 10);
  }
  equals(other) {
    var tmp;
    if (other instanceof Long) {
      tmp = equalsLong(this, other);
    } else {
      tmp = false;
    }
    return tmp;
  }
  hashCode() {
    return hashCode(this);
  }
  valueOf() {
    return toNumber(this);
  }
}
class FunctionAdapter {}
class StringCompanionObject {}
class Comparator {}
class Unit {
  toString() {
    return 'kotlin.Unit';
  }
}
class AbstractCollection {
  static new_kotlin_collections_AbstractCollection_s1tlv0_k$($box) {
    return createThis(this, $box);
  }
  contains_aljjnj_k$(element) {
    var tmp$ret$0;
    $l$block_0: {
      var tmp;
      if (isInterface(this, Collection)) {
        tmp = this.isEmpty_y1axqb_k$();
      } else {
        tmp = false;
      }
      if (tmp) {
        tmp$ret$0 = false;
        break $l$block_0;
      }
      var _iterator__ex2g4s = this.iterator_jk1svi_k$();
      while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
        var element_0 = _iterator__ex2g4s.next_20eer_k$();
        if (equals(element_0, element)) {
          tmp$ret$0 = true;
          break $l$block_0;
        }
      }
      tmp$ret$0 = false;
    }
    return tmp$ret$0;
  }
  containsAll_bwkf3g_k$(elements) {
    var tmp$ret$0;
    $l$block_0: {
      var tmp;
      if (isInterface(elements, Collection)) {
        tmp = elements.isEmpty_y1axqb_k$();
      } else {
        tmp = false;
      }
      if (tmp) {
        tmp$ret$0 = true;
        break $l$block_0;
      }
      var _iterator__ex2g4s = elements.iterator_jk1svi_k$();
      while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
        var element = _iterator__ex2g4s.next_20eer_k$();
        if (!this.contains_aljjnj_k$(element)) {
          tmp$ret$0 = false;
          break $l$block_0;
        }
      }
      tmp$ret$0 = true;
    }
    return tmp$ret$0;
  }
  isEmpty_y1axqb_k$() {
    return this.get_size_woubt6_k$() === 0;
  }
  toString() {
    return joinToString_0(this, ', ', '[', ']', VOID, VOID, AbstractCollection$toString$lambda(this));
  }
  toArray() {
    return collectionToArray(this);
  }
}
class AbstractMutableCollection extends AbstractCollection {
  static new_kotlin_collections_AbstractMutableCollection_jgoj1k_k$() {
    return this.new_kotlin_collections_AbstractCollection_s1tlv0_k$();
  }
  remove_cedx0m_k$(element) {
    this.checkIsMutable_jn1ih0_k$();
    var iterator = this.iterator_jk1svi_k$();
    while (iterator.hasNext_bitz1p_k$()) {
      if (equals(iterator.next_20eer_k$(), element)) {
        iterator.remove_ldkf9o_k$();
        return true;
      }
    }
    return false;
  }
  addAll_h3ej1q_k$(elements) {
    this.checkIsMutable_jn1ih0_k$();
    var modified = false;
    var _iterator__ex2g4s = elements.iterator_jk1svi_k$();
    while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
      var element = _iterator__ex2g4s.next_20eer_k$();
      if (this.add_utx5q5_k$(element))
        modified = true;
    }
    return modified;
  }
  retainAll_b9lrv6_k$(elements) {
    this.checkIsMutable_jn1ih0_k$();
    var tmp = isInterface(this, MutableIterable) ? this : THROW_CCE();
    return removeAll_0(tmp, AbstractMutableCollection$retainAll$lambda(elements));
  }
  toJSON() {
    return this.toArray();
  }
  checkIsMutable_jn1ih0_k$() {
  }
}
class IteratorImpl {
  constructor($outer, $box) {
    boxApply(this, $box);
    this.$this_1 = $outer;
    this.index_1 = 0;
    this.last_1 = -1;
  }
  hasNext_bitz1p_k$() {
    return this.index_1 < this.$this_1.get_size_woubt6_k$();
  }
  next_20eer_k$() {
    if (!this.hasNext_bitz1p_k$())
      throw NoSuchElementException.new_kotlin_NoSuchElementException_wy3d4q_k$();
    var tmp = this;
    var _unary__edvuaz = this.index_1;
    this.index_1 = _unary__edvuaz + 1 | 0;
    tmp.last_1 = _unary__edvuaz;
    return this.$this_1.get_c1px32_k$(this.last_1);
  }
  remove_ldkf9o_k$() {
    if (!!(this.last_1 === -1)) {
      var message = 'Call next() or previous() before removing element from the iterator.';
      throw IllegalStateException.new_kotlin_IllegalStateException_w47ei6_k$(toString_1(message));
    }
    this.$this_1.removeAt_6niowx_k$(this.last_1);
    this.index_1 = this.last_1;
    this.last_1 = -1;
  }
}
class ListIteratorImpl extends IteratorImpl {
  constructor($outer, index, $box) {
    if ($box === VOID)
      $box = {};
    $box.$this_2 = $outer;
    super($outer, $box);
    Companion_instance_6.checkPositionIndex_w4k0on_k$(index, this.$this_2.get_size_woubt6_k$());
    this.index_1 = index;
  }
  hasPrevious_qh0629_k$() {
    return this.index_1 > 0;
  }
  nextIndex_jshxun_k$() {
    return this.index_1;
  }
  previous_l2dfd5_k$() {
    if (!this.hasPrevious_qh0629_k$())
      throw NoSuchElementException.new_kotlin_NoSuchElementException_wy3d4q_k$();
    var tmp = this;
    this.index_1 = this.index_1 - 1 | 0;
    tmp.last_1 = this.index_1;
    return this.$this_2.get_c1px32_k$(this.last_1);
  }
  previousIndex_4qtyw5_k$() {
    return this.index_1 - 1 | 0;
  }
}
class AbstractMutableList extends AbstractMutableCollection {
  static new_kotlin_collections_AbstractMutableList_ddn594_k$() {
    var $this = this.new_kotlin_collections_AbstractMutableCollection_jgoj1k_k$();
    $this.modCount_1 = 0;
    return $this;
  }
  add_utx5q5_k$(element) {
    this.checkIsMutable_jn1ih0_k$();
    this.add_dl6gt3_k$(this.get_size_woubt6_k$(), element);
    return true;
  }
  clear_j9egeb_k$() {
    this.checkIsMutable_jn1ih0_k$();
    this.removeRange_sm1kzt_k$(0, this.get_size_woubt6_k$());
  }
  iterator_jk1svi_k$() {
    return new IteratorImpl(this);
  }
  contains_aljjnj_k$(element) {
    return this.indexOf_si1fv9_k$(element) >= 0;
  }
  indexOf_si1fv9_k$(element) {
    var tmp$ret$0;
    $l$block: {
      var index = 0;
      var _iterator__ex2g4s = this.iterator_jk1svi_k$();
      while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
        var item = _iterator__ex2g4s.next_20eer_k$();
        if (equals(item, element)) {
          tmp$ret$0 = index;
          break $l$block;
        }
        index = index + 1 | 0;
      }
      tmp$ret$0 = -1;
    }
    return tmp$ret$0;
  }
  listIterator_70e65o_k$(index) {
    return new ListIteratorImpl(this, index);
  }
  subList_xle3r2_k$(fromIndex, toIndex) {
    return SubList.new_kotlin_collections_AbstractMutableList_SubList_s4x9by_k$(this, fromIndex, toIndex);
  }
  removeRange_sm1kzt_k$(fromIndex, toIndex) {
    var iterator = this.listIterator_70e65o_k$(fromIndex);
    var times = toIndex - fromIndex | 0;
    var inductionVariable = 0;
    if (inductionVariable < times)
      do {
        var index = inductionVariable;
        inductionVariable = inductionVariable + 1 | 0;
        iterator.next_20eer_k$();
        iterator.remove_ldkf9o_k$();
      }
       while (inductionVariable < times);
  }
  equals(other) {
    if (other === this)
      return true;
    if (!(!(other == null) ? isInterface(other, KtList) : false))
      return false;
    return Companion_instance_6.orderedEquals_jt170c_k$(this, other);
  }
  hashCode() {
    return Companion_instance_6.orderedHashCode_srkix_k$(this);
  }
}
class RandomAccess {}
class SubList extends AbstractMutableList {
  constructor(list, fromIndex, toIndex) {
    return new.target.new_kotlin_collections_AbstractMutableList_SubList_s4x9by_k$(list, fromIndex, toIndex);
  }
  static new_kotlin_collections_AbstractMutableList_SubList_s4x9by_k$(list, fromIndex, toIndex) {
    var $this = this.new_kotlin_collections_AbstractMutableList_ddn594_k$();
    $this.list_1 = list;
    $this.fromIndex_1 = fromIndex;
    $this._size_1 = 0;
    Companion_instance_6.checkRangeIndexes_mmy49x_k$($this.fromIndex_1, toIndex, $this.list_1.get_size_woubt6_k$());
    $this._size_1 = toIndex - $this.fromIndex_1 | 0;
    return $this;
  }
  add_dl6gt3_k$(index, element) {
    Companion_instance_6.checkPositionIndex_w4k0on_k$(index, this._size_1);
    this.list_1.add_dl6gt3_k$(this.fromIndex_1 + index | 0, element);
    this._size_1 = this._size_1 + 1 | 0;
  }
  get_c1px32_k$(index) {
    Companion_instance_6.checkElementIndex_s0yg86_k$(index, this._size_1);
    return this.list_1.get_c1px32_k$(this.fromIndex_1 + index | 0);
  }
  removeAt_6niowx_k$(index) {
    Companion_instance_6.checkElementIndex_s0yg86_k$(index, this._size_1);
    var result = this.list_1.removeAt_6niowx_k$(this.fromIndex_1 + index | 0);
    this._size_1 = this._size_1 - 1 | 0;
    return result;
  }
  set_82063s_k$(index, element) {
    Companion_instance_6.checkElementIndex_s0yg86_k$(index, this._size_1);
    return this.list_1.set_82063s_k$(this.fromIndex_1 + index | 0, element);
  }
  removeRange_sm1kzt_k$(fromIndex, toIndex) {
    this.list_1.removeRange_sm1kzt_k$(this.fromIndex_1 + fromIndex | 0, this.fromIndex_1 + toIndex | 0);
    this._size_1 = this._size_1 - (toIndex - fromIndex | 0) | 0;
  }
  get_size_woubt6_k$() {
    return this._size_1;
  }
  checkIsMutable_jn1ih0_k$() {
    return this.list_1.checkIsMutable_jn1ih0_k$();
  }
}
class AbstractMap {
  static new_kotlin_collections_AbstractMap_5v98o7_k$() {
    var $this = createThis(this);
    $this._keys_1 = null;
    $this._values_1 = null;
    return $this;
  }
  containsKey_aw81wo_k$(key) {
    return !(implFindEntry(this, key) == null);
  }
  containsValue_yf2ykl_k$(value) {
    var tmp0 = this.get_entries_p20ztl_k$();
    var tmp$ret$0;
    $l$block_0: {
      var tmp;
      if (isInterface(tmp0, Collection)) {
        tmp = tmp0.isEmpty_y1axqb_k$();
      } else {
        tmp = false;
      }
      if (tmp) {
        tmp$ret$0 = false;
        break $l$block_0;
      }
      var _iterator__ex2g4s = tmp0.iterator_jk1svi_k$();
      while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
        var element = _iterator__ex2g4s.next_20eer_k$();
        if (equals(element.get_value_j01efc_k$(), value)) {
          tmp$ret$0 = true;
          break $l$block_0;
        }
      }
      tmp$ret$0 = false;
    }
    return tmp$ret$0;
  }
  containsEntry_50dpfo_k$(entry) {
    if (!(!(entry == null) ? isInterface(entry, Entry) : false))
      return false;
    var key = entry.get_key_18j28a_k$();
    var value = entry.get_value_j01efc_k$();
    var ourValue = (isInterface(this, KtMap) ? this : THROW_CCE()).get_wei43m_k$(key);
    if (!equals(value, ourValue)) {
      return false;
    }
    var tmp;
    if (ourValue == null) {
      tmp = !(isInterface(this, KtMap) ? this : THROW_CCE()).containsKey_aw81wo_k$(key);
    } else {
      tmp = false;
    }
    if (tmp) {
      return false;
    }
    return true;
  }
  equals(other) {
    if (other === this)
      return true;
    if (!(!(other == null) ? isInterface(other, KtMap) : false))
      return false;
    if (!(this.get_size_woubt6_k$() === other.get_size_woubt6_k$()))
      return false;
    var tmp0 = other.get_entries_p20ztl_k$();
    var tmp$ret$0;
    $l$block_0: {
      var tmp;
      if (isInterface(tmp0, Collection)) {
        tmp = tmp0.isEmpty_y1axqb_k$();
      } else {
        tmp = false;
      }
      if (tmp) {
        tmp$ret$0 = true;
        break $l$block_0;
      }
      var _iterator__ex2g4s = tmp0.iterator_jk1svi_k$();
      while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
        var element = _iterator__ex2g4s.next_20eer_k$();
        if (!this.containsEntry_50dpfo_k$(element)) {
          tmp$ret$0 = false;
          break $l$block_0;
        }
      }
      tmp$ret$0 = true;
    }
    return tmp$ret$0;
  }
  get_wei43m_k$(key) {
    var tmp0_safe_receiver = implFindEntry(this, key);
    return tmp0_safe_receiver == null ? null : tmp0_safe_receiver.get_value_j01efc_k$();
  }
  hashCode() {
    return hashCode_0(this.get_entries_p20ztl_k$());
  }
  isEmpty_y1axqb_k$() {
    return this.get_size_woubt6_k$() === 0;
  }
  get_size_woubt6_k$() {
    return this.get_entries_p20ztl_k$().get_size_woubt6_k$();
  }
  get_keys_wop4xp_k$() {
    if (this._keys_1 == null) {
      var tmp = this;
      tmp._keys_1 = AbstractMap$keys$1.new_kotlin_collections_AbstractMap__no_name_provided__tjdmmj_k$(this);
    }
    return ensureNotNull(this._keys_1);
  }
  toString() {
    var tmp = this.get_entries_p20ztl_k$();
    return joinToString_0(tmp, ', ', '{', '}', VOID, VOID, AbstractMap$toString$lambda(this));
  }
  get_values_ksazhn_k$() {
    if (this._values_1 == null) {
      var tmp = this;
      tmp._values_1 = AbstractMap$values$1.new_kotlin_collections_AbstractMap__no_name_provided__g3sttz_k$(this);
    }
    return ensureNotNull(this._values_1);
  }
}
class AbstractMutableMap extends AbstractMap {
  static new_kotlin_collections_AbstractMutableMap_wd9kkp_k$() {
    var $this = this.new_kotlin_collections_AbstractMap_5v98o7_k$();
    $this.keysView_1 = null;
    $this.valuesView_1 = null;
    return $this;
  }
  createKeysView_aa1bmb_k$() {
    return HashMapKeysDefault.new_kotlin_collections_HashMapKeysDefault_648rfm_k$(this);
  }
  createValuesView_4isqvv_k$() {
    return HashMapValuesDefault.new_kotlin_collections_HashMapValuesDefault_49ry7k_k$(this);
  }
  get_keys_wop4xp_k$() {
    var tmp0_elvis_lhs = this.keysView_1;
    var tmp;
    if (tmp0_elvis_lhs == null) {
      var this_0 = this.createKeysView_aa1bmb_k$();
      this.keysView_1 = this_0;
      tmp = this_0;
    } else {
      tmp = tmp0_elvis_lhs;
    }
    return tmp;
  }
  get_values_ksazhn_k$() {
    var tmp0_elvis_lhs = this.valuesView_1;
    var tmp;
    if (tmp0_elvis_lhs == null) {
      var this_0 = this.createValuesView_4isqvv_k$();
      this.valuesView_1 = this_0;
      tmp = this_0;
    } else {
      tmp = tmp0_elvis_lhs;
    }
    return tmp;
  }
  putAll_wgg6cj_k$(from) {
    this.checkIsMutable_jn1ih0_k$();
    var _iterator__ex2g4s = from.get_entries_p20ztl_k$().iterator_jk1svi_k$();
    while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
      var _destruct__k2r9zo = _iterator__ex2g4s.next_20eer_k$();
      var key = _destruct__k2r9zo.get_key_18j28a_k$();
      var value = _destruct__k2r9zo.get_value_j01efc_k$();
      this.put_4fpzoq_k$(key, value);
    }
  }
  remove_gppy8k_k$(key) {
    this.checkIsMutable_jn1ih0_k$();
    var iter = this.get_entries_p20ztl_k$().iterator_jk1svi_k$();
    while (iter.hasNext_bitz1p_k$()) {
      var entry = iter.next_20eer_k$();
      var k = entry.get_key_18j28a_k$();
      if (equals(key, k)) {
        var value = entry.get_value_j01efc_k$();
        iter.remove_ldkf9o_k$();
        return value;
      }
    }
    return null;
  }
  checkIsMutable_jn1ih0_k$() {
  }
}
class AbstractMutableSet extends AbstractMutableCollection {
  static new_kotlin_collections_AbstractMutableSet_v3jhzq_k$() {
    return this.new_kotlin_collections_AbstractMutableCollection_jgoj1k_k$();
  }
  equals(other) {
    if (other === this)
      return true;
    if (!(!(other == null) ? isInterface(other, KtSet) : false))
      return false;
    return Companion_instance_8.setEquals_mjzluv_k$(this, other);
  }
  hashCode() {
    return Companion_instance_8.unorderedHashCode_8c2ypq_k$(this);
  }
}
class Companion_2 {
  constructor() {
    Companion_instance_2 = this;
    var tmp = this;
    var this_0 = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(0);
    this_0.isReadOnly_1 = true;
    tmp.Empty_1 = this_0;
  }
}
class ArrayList extends AbstractMutableList {
  constructor(array) {
    return new.target.new_kotlin_collections_ArrayList_qfbsh5_k$(array);
  }
  static new_kotlin_collections_ArrayList_qfbsh5_k$(array) {
    Companion_getInstance_2();
    var $this = this.new_kotlin_collections_AbstractMutableList_ddn594_k$();
    $this.array_1 = array;
    $this.isReadOnly_1 = false;
    return $this;
  }
  static new_kotlin_collections_ArrayList_ony0vx_k$() {
    Companion_getInstance_2();
    var tmp$ret$0 = [];
    return this.new_kotlin_collections_ArrayList_qfbsh5_k$(tmp$ret$0);
  }
  static new_kotlin_collections_ArrayList_tdd6ob_k$(initialCapacity) {
    Companion_getInstance_2();
    var tmp$ret$0 = [];
    var $this = this.new_kotlin_collections_ArrayList_qfbsh5_k$(tmp$ret$0);
    if (!(initialCapacity >= 0)) {
      var message = 'Negative initial capacity: ' + initialCapacity;
      throw IllegalArgumentException.new_kotlin_IllegalArgumentException_sfqr8_k$(toString_1(message));
    }
    return $this;
  }
  static new_kotlin_collections_ArrayList_nk3udn_k$(elements) {
    Companion_getInstance_2();
    var tmp$ret$0 = copyToArray(elements);
    return this.new_kotlin_collections_ArrayList_qfbsh5_k$(tmp$ret$0);
  }
  get_size_woubt6_k$() {
    return this.array_1.length;
  }
  get_c1px32_k$(index) {
    return this.array_1[rangeCheck(this, index)];
  }
  set_82063s_k$(index, element) {
    this.checkIsMutable_jn1ih0_k$();
    rangeCheck(this, index);
    var this_0 = this.array_1[index];
    this.array_1[index] = element;
    return this_0;
  }
  add_utx5q5_k$(element) {
    this.checkIsMutable_jn1ih0_k$();
    this.array_1.push(element);
    this.modCount_1 = this.modCount_1 + 1 | 0;
    return true;
  }
  add_dl6gt3_k$(index, element) {
    this.checkIsMutable_jn1ih0_k$();
    this.array_1.splice(insertionRangeCheck(this, index), 0, element);
    this.modCount_1 = this.modCount_1 + 1 | 0;
  }
  addAll_h3ej1q_k$(elements) {
    this.checkIsMutable_jn1ih0_k$();
    if (elements.isEmpty_y1axqb_k$())
      return false;
    var offset = increaseLength(this, elements.get_size_woubt6_k$());
    var index = 0;
    var _iterator__ex2g4s = elements.iterator_jk1svi_k$();
    while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
      var item = _iterator__ex2g4s.next_20eer_k$();
      var _unary__edvuaz = index;
      index = _unary__edvuaz + 1 | 0;
      var index_0 = checkIndexOverflow(_unary__edvuaz);
      this.array_1[offset + index_0 | 0] = item;
    }
    this.modCount_1 = this.modCount_1 + 1 | 0;
    return true;
  }
  removeAt_6niowx_k$(index) {
    this.checkIsMutable_jn1ih0_k$();
    rangeCheck(this, index);
    this.modCount_1 = this.modCount_1 + 1 | 0;
    var tmp;
    if (index === get_lastIndex_0(this)) {
      tmp = this.array_1.pop();
    } else {
      tmp = this.array_1.splice(index, 1)[0];
    }
    return tmp;
  }
  remove_cedx0m_k$(element) {
    this.checkIsMutable_jn1ih0_k$();
    var inductionVariable = 0;
    var last = this.array_1.length - 1 | 0;
    if (inductionVariable <= last)
      do {
        var index = inductionVariable;
        inductionVariable = inductionVariable + 1 | 0;
        if (equals(this.array_1[index], element)) {
          this.array_1.splice(index, 1);
          this.modCount_1 = this.modCount_1 + 1 | 0;
          return true;
        }
      }
       while (inductionVariable <= last);
    return false;
  }
  removeRange_sm1kzt_k$(fromIndex, toIndex) {
    this.checkIsMutable_jn1ih0_k$();
    this.modCount_1 = this.modCount_1 + 1 | 0;
    this.array_1.splice(fromIndex, toIndex - fromIndex | 0);
  }
  clear_j9egeb_k$() {
    this.checkIsMutable_jn1ih0_k$();
    var tmp = this;
    tmp.array_1 = [];
    this.modCount_1 = this.modCount_1 + 1 | 0;
  }
  indexOf_si1fv9_k$(element) {
    return indexOf(this.array_1, element);
  }
  toString() {
    return arrayToString(this.array_1);
  }
  toArray_jjyjqa_k$() {
    return [].slice.call(this.array_1);
  }
  toArray() {
    return this.toArray_jjyjqa_k$();
  }
  checkIsMutable_jn1ih0_k$() {
    if (this.isReadOnly_1)
      throw UnsupportedOperationException.new_kotlin_UnsupportedOperationException_cv3bvm_k$();
  }
}
class HashMap extends AbstractMutableMap {
  static new_kotlin_collections_HashMap_xg4pkp_k$(internalMap) {
    var $this = this.new_kotlin_collections_AbstractMutableMap_wd9kkp_k$();
    init_kotlin_collections_HashMap($this);
    $this.internalMap_1 = internalMap;
    return $this;
  }
  static new_kotlin_collections_HashMap_2a5kxx_k$() {
    return this.new_kotlin_collections_HashMap_xg4pkp_k$(InternalHashMap.new_kotlin_collections_InternalHashMap_iefrky_k$());
  }
  static new_kotlin_collections_HashMap_kycc7v_k$(initialCapacity, loadFactor) {
    return this.new_kotlin_collections_HashMap_xg4pkp_k$(InternalHashMap.new_kotlin_collections_InternalHashMap_uj162q_k$(initialCapacity, loadFactor));
  }
  static new_kotlin_collections_HashMap_5ewlp_k$(initialCapacity) {
    return this.new_kotlin_collections_HashMap_kycc7v_k$(initialCapacity, 1.0);
  }
  static new_kotlin_collections_HashMap_gc38m_k$(original) {
    return this.new_kotlin_collections_HashMap_xg4pkp_k$(InternalHashMap.new_kotlin_collections_InternalHashMap_c4hmjh_k$(original));
  }
  clear_j9egeb_k$() {
    this.internalMap_1.clear_j9egeb_k$();
  }
  containsKey_aw81wo_k$(key) {
    return this.internalMap_1.contains_vbgn2f_k$(key);
  }
  containsValue_yf2ykl_k$(value) {
    return this.internalMap_1.containsValue_yf2ykl_k$(value);
  }
  createKeysView_aa1bmb_k$() {
    return HashMapKeys.new_kotlin_collections_HashMapKeys_s1wvpe_k$(this.internalMap_1);
  }
  createValuesView_4isqvv_k$() {
    return HashMapValues.new_kotlin_collections_HashMapValues_4lttdc_k$(this.internalMap_1);
  }
  get_entries_p20ztl_k$() {
    var tmp0_elvis_lhs = this.entriesView_1;
    var tmp;
    if (tmp0_elvis_lhs == null) {
      var this_0 = HashMapEntrySet.new_kotlin_collections_HashMapEntrySet_7nlww9_k$(this.internalMap_1);
      this.entriesView_1 = this_0;
      tmp = this_0;
    } else {
      tmp = tmp0_elvis_lhs;
    }
    return tmp;
  }
  get_wei43m_k$(key) {
    return this.internalMap_1.get_wei43m_k$(key);
  }
  put_4fpzoq_k$(key, value) {
    return this.internalMap_1.put_4fpzoq_k$(key, value);
  }
  remove_gppy8k_k$(key) {
    return this.internalMap_1.remove_gppy8k_k$(key);
  }
  get_size_woubt6_k$() {
    return this.internalMap_1.get_size_woubt6_k$();
  }
  putAll_wgg6cj_k$(from) {
    return this.internalMap_1.putAll_wgg6cj_k$(from);
  }
}
class HashMapKeys extends AbstractMutableSet {
  constructor(backing) {
    return new.target.new_kotlin_collections_HashMapKeys_s1wvpe_k$(backing);
  }
  static new_kotlin_collections_HashMapKeys_s1wvpe_k$(backing) {
    var $this = this.new_kotlin_collections_AbstractMutableSet_v3jhzq_k$();
    $this.backing_1 = backing;
    return $this;
  }
  get_size_woubt6_k$() {
    return this.backing_1.get_size_woubt6_k$();
  }
  isEmpty_y1axqb_k$() {
    return this.backing_1.get_size_woubt6_k$() === 0;
  }
  contains_aljjnj_k$(element) {
    return this.backing_1.contains_vbgn2f_k$(element);
  }
  add_utx5q5_k$(element) {
    throw UnsupportedOperationException.new_kotlin_UnsupportedOperationException_cv3bvm_k$();
  }
  addAll_h3ej1q_k$(elements) {
    throw UnsupportedOperationException.new_kotlin_UnsupportedOperationException_cv3bvm_k$();
  }
  iterator_jk1svi_k$() {
    return this.backing_1.keysIterator_mjslfm_k$();
  }
  checkIsMutable_jn1ih0_k$() {
    return this.backing_1.checkIsMutable_h5js84_k$();
  }
}
class HashMapValues extends AbstractMutableCollection {
  constructor(backing) {
    return new.target.new_kotlin_collections_HashMapValues_4lttdc_k$(backing);
  }
  static new_kotlin_collections_HashMapValues_4lttdc_k$(backing) {
    var $this = this.new_kotlin_collections_AbstractMutableCollection_jgoj1k_k$();
    $this.backing_1 = backing;
    return $this;
  }
  get_size_woubt6_k$() {
    return this.backing_1.get_size_woubt6_k$();
  }
  isEmpty_y1axqb_k$() {
    return this.backing_1.get_size_woubt6_k$() === 0;
  }
  contains_m22g8e_k$(element) {
    return this.backing_1.containsValue_yf2ykl_k$(element);
  }
  contains_aljjnj_k$(element) {
    if (!true)
      return false;
    return this.contains_m22g8e_k$(element);
  }
  add_sqnzo4_k$(element) {
    throw UnsupportedOperationException.new_kotlin_UnsupportedOperationException_cv3bvm_k$();
  }
  add_utx5q5_k$(element) {
    return this.add_sqnzo4_k$(element);
  }
  addAll_h3ejgd_k$(elements) {
    throw UnsupportedOperationException.new_kotlin_UnsupportedOperationException_cv3bvm_k$();
  }
  addAll_h3ej1q_k$(elements) {
    return this.addAll_h3ejgd_k$(elements);
  }
  iterator_jk1svi_k$() {
    return this.backing_1.valuesIterator_3ptos0_k$();
  }
  checkIsMutable_jn1ih0_k$() {
    return this.backing_1.checkIsMutable_h5js84_k$();
  }
}
class HashMapEntrySetBase extends AbstractMutableSet {
  static new_kotlin_collections_HashMapEntrySetBase_d1wqzd_k$(backing) {
    var $this = this.new_kotlin_collections_AbstractMutableSet_v3jhzq_k$();
    $this.backing_1 = backing;
    return $this;
  }
  get_size_woubt6_k$() {
    return this.backing_1.get_size_woubt6_k$();
  }
  isEmpty_y1axqb_k$() {
    return this.backing_1.get_size_woubt6_k$() === 0;
  }
  contains_pftbw2_k$(element) {
    return this.backing_1.containsEntry_jg6xfi_k$(element);
  }
  contains_aljjnj_k$(element) {
    if (!(!(element == null) ? isInterface(element, Entry) : false))
      return false;
    return this.contains_pftbw2_k$((!(element == null) ? isInterface(element, Entry) : false) ? element : THROW_CCE());
  }
  add_k8z7xs_k$(element) {
    throw UnsupportedOperationException.new_kotlin_UnsupportedOperationException_cv3bvm_k$();
  }
  add_utx5q5_k$(element) {
    return this.add_k8z7xs_k$((!(element == null) ? isInterface(element, Entry) : false) ? element : THROW_CCE());
  }
  addAll_h3ej1q_k$(elements) {
    throw UnsupportedOperationException.new_kotlin_UnsupportedOperationException_cv3bvm_k$();
  }
  containsAll_bwkf3g_k$(elements) {
    return this.backing_1.containsAllEntries_m9iqdx_k$(elements);
  }
  checkIsMutable_jn1ih0_k$() {
    return this.backing_1.checkIsMutable_h5js84_k$();
  }
}
class HashMapEntrySet extends HashMapEntrySetBase {
  constructor(backing) {
    return new.target.new_kotlin_collections_HashMapEntrySet_7nlww9_k$(backing);
  }
  static new_kotlin_collections_HashMapEntrySet_7nlww9_k$(backing) {
    return this.new_kotlin_collections_HashMapEntrySetBase_d1wqzd_k$(backing);
  }
  iterator_jk1svi_k$() {
    return this.backing_1.entriesIterator_or017i_k$();
  }
}
class HashMapKeysDefault$iterator$1 {
  constructor($entryIterator) {
    this.$entryIterator_1 = $entryIterator;
  }
  hasNext_bitz1p_k$() {
    return this.$entryIterator_1.hasNext_bitz1p_k$();
  }
  next_20eer_k$() {
    return this.$entryIterator_1.next_20eer_k$().get_key_18j28a_k$();
  }
  remove_ldkf9o_k$() {
    return this.$entryIterator_1.remove_ldkf9o_k$();
  }
}
class HashMapKeysDefault extends AbstractMutableSet {
  constructor(backingMap) {
    return new.target.new_kotlin_collections_HashMapKeysDefault_648rfm_k$(backingMap);
  }
  static new_kotlin_collections_HashMapKeysDefault_648rfm_k$(backingMap) {
    var $this = this.new_kotlin_collections_AbstractMutableSet_v3jhzq_k$();
    $this.backingMap_1 = backingMap;
    return $this;
  }
  add_b330zt_k$(element) {
    throw UnsupportedOperationException.new_kotlin_UnsupportedOperationException_chzcdl_k$('Add is not supported on keys');
  }
  add_utx5q5_k$(element) {
    return this.add_b330zt_k$(element);
  }
  contains_vbgn2f_k$(element) {
    return this.backingMap_1.containsKey_aw81wo_k$(element);
  }
  contains_aljjnj_k$(element) {
    if (!true)
      return false;
    return this.contains_vbgn2f_k$(element);
  }
  iterator_jk1svi_k$() {
    var entryIterator = this.backingMap_1.get_entries_p20ztl_k$().iterator_jk1svi_k$();
    return new HashMapKeysDefault$iterator$1(entryIterator);
  }
  get_size_woubt6_k$() {
    return this.backingMap_1.get_size_woubt6_k$();
  }
  checkIsMutable_jn1ih0_k$() {
    return this.backingMap_1.checkIsMutable_jn1ih0_k$();
  }
}
class HashMapValuesDefault$iterator$1 {
  constructor($entryIterator) {
    this.$entryIterator_1 = $entryIterator;
  }
  hasNext_bitz1p_k$() {
    return this.$entryIterator_1.hasNext_bitz1p_k$();
  }
  next_20eer_k$() {
    return this.$entryIterator_1.next_20eer_k$().get_value_j01efc_k$();
  }
  remove_ldkf9o_k$() {
    return this.$entryIterator_1.remove_ldkf9o_k$();
  }
}
class HashMapValuesDefault extends AbstractMutableCollection {
  constructor(backingMap) {
    return new.target.new_kotlin_collections_HashMapValuesDefault_49ry7k_k$(backingMap);
  }
  static new_kotlin_collections_HashMapValuesDefault_49ry7k_k$(backingMap) {
    var $this = this.new_kotlin_collections_AbstractMutableCollection_jgoj1k_k$();
    $this.backingMap_1 = backingMap;
    return $this;
  }
  add_sqnzo4_k$(element) {
    throw UnsupportedOperationException.new_kotlin_UnsupportedOperationException_chzcdl_k$('Add is not supported on values');
  }
  add_utx5q5_k$(element) {
    return this.add_sqnzo4_k$(element);
  }
  contains_m22g8e_k$(element) {
    return this.backingMap_1.containsValue_yf2ykl_k$(element);
  }
  contains_aljjnj_k$(element) {
    if (!true)
      return false;
    return this.contains_m22g8e_k$(element);
  }
  iterator_jk1svi_k$() {
    var entryIterator = this.backingMap_1.get_entries_p20ztl_k$().iterator_jk1svi_k$();
    return new HashMapValuesDefault$iterator$1(entryIterator);
  }
  get_size_woubt6_k$() {
    return this.backingMap_1.get_size_woubt6_k$();
  }
  checkIsMutable_jn1ih0_k$() {
    return this.backingMap_1.checkIsMutable_jn1ih0_k$();
  }
}
class HashSet extends AbstractMutableSet {
  static new_kotlin_collections_HashSet_1vjklh_k$(map) {
    var $this = this.new_kotlin_collections_AbstractMutableSet_v3jhzq_k$();
    init_kotlin_collections_HashSet($this);
    $this.internalMap_1 = map;
    return $this;
  }
  static new_kotlin_collections_HashSet_ovxcsm_k$() {
    return this.new_kotlin_collections_HashSet_1vjklh_k$(InternalHashMap.new_kotlin_collections_InternalHashMap_iefrky_k$());
  }
  static new_kotlin_collections_HashSet_7p4ico_k$(elements) {
    var $this = this.new_kotlin_collections_HashSet_1vjklh_k$(InternalHashMap.new_kotlin_collections_InternalHashMap_jnbws6_k$(elements.get_size_woubt6_k$()));
    var _iterator__ex2g4s = elements.iterator_jk1svi_k$();
    while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
      var element = _iterator__ex2g4s.next_20eer_k$();
      $this.internalMap_1.put_4fpzoq_k$(element, true);
    }
    return $this;
  }
  static new_kotlin_collections_HashSet_uopk62_k$(initialCapacity, loadFactor) {
    return this.new_kotlin_collections_HashSet_1vjklh_k$(InternalHashMap.new_kotlin_collections_InternalHashMap_uj162q_k$(initialCapacity, loadFactor));
  }
  static new_kotlin_collections_HashSet_9nbh5e_k$(initialCapacity) {
    return this.new_kotlin_collections_HashSet_uopk62_k$(initialCapacity, 1.0);
  }
  add_utx5q5_k$(element) {
    return this.internalMap_1.put_4fpzoq_k$(element, true) == null;
  }
  contains_aljjnj_k$(element) {
    return this.internalMap_1.contains_vbgn2f_k$(element);
  }
  isEmpty_y1axqb_k$() {
    return this.internalMap_1.get_size_woubt6_k$() === 0;
  }
  iterator_jk1svi_k$() {
    return this.internalMap_1.keysIterator_mjslfm_k$();
  }
  get_size_woubt6_k$() {
    return this.internalMap_1.get_size_woubt6_k$();
  }
}
class Companion_3 {
  constructor() {
    this.MAGIC_1 = -1640531527;
    this.INITIAL_CAPACITY_1 = 8;
    this.INITIAL_MAX_PROBE_DISTANCE_1 = 2;
    this.TOMBSTONE_1 = -1;
  }
}
class Itr {
  constructor(map) {
    this.map_1 = map;
    this.index_1 = 0;
    this.lastIndex_1 = -1;
    this.expectedModCount_1 = this.map_1.modCount_1;
    this.initNext_evzkid_k$();
  }
  initNext_evzkid_k$() {
    while (this.index_1 < this.map_1.length_1 && this.map_1.presenceArray_1[this.index_1] < 0) {
      this.index_1 = this.index_1 + 1 | 0;
    }
  }
  hasNext_bitz1p_k$() {
    return this.index_1 < this.map_1.length_1;
  }
  remove_ldkf9o_k$() {
    this.checkForComodification_o4dljl_k$();
    if (!!(this.lastIndex_1 === -1)) {
      var message = 'Call next() before removing element from the iterator.';
      throw IllegalStateException.new_kotlin_IllegalStateException_w47ei6_k$(toString_1(message));
    }
    this.map_1.checkIsMutable_h5js84_k$();
    removeEntryAt(this.map_1, this.lastIndex_1);
    this.lastIndex_1 = -1;
    this.expectedModCount_1 = this.map_1.modCount_1;
  }
  checkForComodification_o4dljl_k$() {
    if (!(this.map_1.modCount_1 === this.expectedModCount_1))
      throw ConcurrentModificationException.new_kotlin_ConcurrentModificationException_fy07nh_k$();
  }
}
class KeysItr extends Itr {
  next_20eer_k$() {
    this.checkForComodification_o4dljl_k$();
    if (this.index_1 >= this.map_1.length_1)
      throw NoSuchElementException.new_kotlin_NoSuchElementException_wy3d4q_k$();
    var tmp = this;
    var _unary__edvuaz = this.index_1;
    this.index_1 = _unary__edvuaz + 1 | 0;
    tmp.lastIndex_1 = _unary__edvuaz;
    var result = this.map_1.keysArray_1[this.lastIndex_1];
    this.initNext_evzkid_k$();
    return result;
  }
}
class ValuesItr extends Itr {
  next_20eer_k$() {
    this.checkForComodification_o4dljl_k$();
    if (this.index_1 >= this.map_1.length_1)
      throw NoSuchElementException.new_kotlin_NoSuchElementException_wy3d4q_k$();
    var tmp = this;
    var _unary__edvuaz = this.index_1;
    this.index_1 = _unary__edvuaz + 1 | 0;
    tmp.lastIndex_1 = _unary__edvuaz;
    var result = ensureNotNull(this.map_1.valuesArray_1)[this.lastIndex_1];
    this.initNext_evzkid_k$();
    return result;
  }
}
class EntriesItr extends Itr {
  next_20eer_k$() {
    this.checkForComodification_o4dljl_k$();
    if (this.index_1 >= this.map_1.length_1)
      throw NoSuchElementException.new_kotlin_NoSuchElementException_wy3d4q_k$();
    var tmp = this;
    var _unary__edvuaz = this.index_1;
    this.index_1 = _unary__edvuaz + 1 | 0;
    tmp.lastIndex_1 = _unary__edvuaz;
    var result = new EntryRef(this.map_1, this.lastIndex_1);
    this.initNext_evzkid_k$();
    return result;
  }
  nextHashCode_b13whm_k$() {
    if (this.index_1 >= this.map_1.length_1)
      throw NoSuchElementException.new_kotlin_NoSuchElementException_wy3d4q_k$();
    var tmp = this;
    var _unary__edvuaz = this.index_1;
    this.index_1 = _unary__edvuaz + 1 | 0;
    tmp.lastIndex_1 = _unary__edvuaz;
    var tmp0_safe_receiver = this.map_1.keysArray_1[this.lastIndex_1];
    var tmp1_elvis_lhs = tmp0_safe_receiver == null ? null : hashCode_0(tmp0_safe_receiver);
    var tmp_0 = tmp1_elvis_lhs == null ? 0 : tmp1_elvis_lhs;
    var tmp0_safe_receiver_0 = ensureNotNull(this.map_1.valuesArray_1)[this.lastIndex_1];
    var tmp1_elvis_lhs_0 = tmp0_safe_receiver_0 == null ? null : hashCode_0(tmp0_safe_receiver_0);
    var result = tmp_0 ^ (tmp1_elvis_lhs_0 == null ? 0 : tmp1_elvis_lhs_0);
    this.initNext_evzkid_k$();
    return result;
  }
  nextAppendString_konuli_k$(sb) {
    if (this.index_1 >= this.map_1.length_1)
      throw NoSuchElementException.new_kotlin_NoSuchElementException_wy3d4q_k$();
    var tmp = this;
    var _unary__edvuaz = this.index_1;
    this.index_1 = _unary__edvuaz + 1 | 0;
    tmp.lastIndex_1 = _unary__edvuaz;
    var key = this.map_1.keysArray_1[this.lastIndex_1];
    if (equals(key, this.map_1))
      sb.append_22ad7x_k$('(this Map)');
    else
      sb.append_t8pm91_k$(key);
    sb.append_58al37_k$(_Char___init__impl__6a9atx(61));
    var value = ensureNotNull(this.map_1.valuesArray_1)[this.lastIndex_1];
    if (equals(value, this.map_1))
      sb.append_22ad7x_k$('(this Map)');
    else
      sb.append_t8pm91_k$(value);
    this.initNext_evzkid_k$();
  }
}
class EntryRef {
  constructor(map, index) {
    this.map_1 = map;
    this.index_1 = index;
    this.expectedModCount_1 = this.map_1.modCount_1;
  }
  get_key_18j28a_k$() {
    checkForComodification(this);
    return this.map_1.keysArray_1[this.index_1];
  }
  get_value_j01efc_k$() {
    checkForComodification(this);
    return ensureNotNull(this.map_1.valuesArray_1)[this.index_1];
  }
  setValue_9cjski_k$(newValue) {
    checkForComodification(this);
    this.map_1.checkIsMutable_h5js84_k$();
    var valuesArray = allocateValuesArray(this.map_1);
    var oldValue = valuesArray[this.index_1];
    valuesArray[this.index_1] = newValue;
    return oldValue;
  }
  equals(other) {
    var tmp;
    var tmp_0;
    if (!(other == null) ? isInterface(other, Entry) : false) {
      tmp_0 = equals(other.get_key_18j28a_k$(), this.get_key_18j28a_k$());
    } else {
      tmp_0 = false;
    }
    if (tmp_0) {
      tmp = equals(other.get_value_j01efc_k$(), this.get_value_j01efc_k$());
    } else {
      tmp = false;
    }
    return tmp;
  }
  hashCode() {
    var tmp0_safe_receiver = this.get_key_18j28a_k$();
    var tmp1_elvis_lhs = tmp0_safe_receiver == null ? null : hashCode_0(tmp0_safe_receiver);
    var tmp = tmp1_elvis_lhs == null ? 0 : tmp1_elvis_lhs;
    var tmp0_safe_receiver_0 = this.get_value_j01efc_k$();
    var tmp1_elvis_lhs_0 = tmp0_safe_receiver_0 == null ? null : hashCode_0(tmp0_safe_receiver_0);
    return tmp ^ (tmp1_elvis_lhs_0 == null ? 0 : tmp1_elvis_lhs_0);
  }
  toString() {
    return toString_0(this.get_key_18j28a_k$()) + '=' + toString_0(this.get_value_j01efc_k$());
  }
}
class InternalMap {}
function containsAllEntries(m) {
  var tmp$ret$0;
  $l$block_0: {
    var tmp;
    if (isInterface(m, Collection)) {
      tmp = m.isEmpty_y1axqb_k$();
    } else {
      tmp = false;
    }
    if (tmp) {
      tmp$ret$0 = true;
      break $l$block_0;
    }
    var _iterator__ex2g4s = m.iterator_jk1svi_k$();
    while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
      var element = _iterator__ex2g4s.next_20eer_k$();
      var entry = element;
      var tmp_0;
      if (!(entry == null) ? isInterface(entry, Entry) : false) {
        tmp_0 = this.containsOtherEntry_yvdc55_k$(entry);
      } else {
        tmp_0 = false;
      }
      if (!tmp_0) {
        tmp$ret$0 = false;
        break $l$block_0;
      }
    }
    tmp$ret$0 = true;
  }
  return tmp$ret$0;
}
class InternalHashMap {
  constructor(keysArray, valuesArray, presenceArray, hashArray, maxProbeDistance, length) {
    return new.target.new_kotlin_collections_InternalHashMap_xusumo_k$(keysArray, valuesArray, presenceArray, hashArray, maxProbeDistance, length);
  }
  static new_kotlin_collections_InternalHashMap_xusumo_k$(keysArray, valuesArray, presenceArray, hashArray, maxProbeDistance, length) {
    var $this = createThis(this);
    $this.keysArray_1 = keysArray;
    $this.valuesArray_1 = valuesArray;
    $this.presenceArray_1 = presenceArray;
    $this.hashArray_1 = hashArray;
    $this.maxProbeDistance_1 = maxProbeDistance;
    $this.length_1 = length;
    $this.hashShift_1 = computeShift(Companion_instance_3, _get_hashSize__tftcho($this));
    $this.modCount_1 = 0;
    $this._size_1 = 0;
    $this.isReadOnly_1 = false;
    return $this;
  }
  get_size_woubt6_k$() {
    return this._size_1;
  }
  static new_kotlin_collections_InternalHashMap_iefrky_k$() {
    return this.new_kotlin_collections_InternalHashMap_jnbws6_k$(8);
  }
  static new_kotlin_collections_InternalHashMap_jnbws6_k$(initialCapacity) {
    return this.new_kotlin_collections_InternalHashMap_xusumo_k$(arrayOfUninitializedElements(initialCapacity), null, new Int32Array(initialCapacity), new Int32Array(computeHashSize(Companion_instance_3, initialCapacity)), 2, 0);
  }
  static new_kotlin_collections_InternalHashMap_c4hmjh_k$(original) {
    var $this = this.new_kotlin_collections_InternalHashMap_jnbws6_k$(original.get_size_woubt6_k$());
    $this.putAll_wgg6cj_k$(original);
    return $this;
  }
  static new_kotlin_collections_InternalHashMap_uj162q_k$(initialCapacity, loadFactor) {
    var $this = this.new_kotlin_collections_InternalHashMap_jnbws6_k$(initialCapacity);
    if (!(loadFactor > 0)) {
      var message = 'Non-positive load factor: ' + loadFactor;
      throw IllegalArgumentException.new_kotlin_IllegalArgumentException_sfqr8_k$(toString_1(message));
    }
    return $this;
  }
  containsValue_yf2ykl_k$(value) {
    return findValue(this, value) >= 0;
  }
  get_wei43m_k$(key) {
    var index = findKey(this, key);
    if (index < 0)
      return null;
    return ensureNotNull(this.valuesArray_1)[index];
  }
  contains_vbgn2f_k$(key) {
    return findKey(this, key) >= 0;
  }
  put_4fpzoq_k$(key, value) {
    var index = addKey(this, key);
    var valuesArray = allocateValuesArray(this);
    if (index < 0) {
      var oldValue = valuesArray[(-index | 0) - 1 | 0];
      valuesArray[(-index | 0) - 1 | 0] = value;
      return oldValue;
    } else {
      valuesArray[index] = value;
      return null;
    }
  }
  putAll_wgg6cj_k$(from) {
    this.checkIsMutable_h5js84_k$();
    putAllEntries(this, from.get_entries_p20ztl_k$());
  }
  remove_gppy8k_k$(key) {
    this.checkIsMutable_h5js84_k$();
    var index = findKey(this, key);
    if (index < 0)
      return null;
    var oldValue = ensureNotNull(this.valuesArray_1)[index];
    removeEntryAt(this, index);
    return oldValue;
  }
  clear_j9egeb_k$() {
    this.checkIsMutable_h5js84_k$();
    var inductionVariable = 0;
    var last = this.length_1 - 1 | 0;
    if (inductionVariable <= last)
      do {
        var i = inductionVariable;
        inductionVariable = inductionVariable + 1 | 0;
        var hash = this.presenceArray_1[i];
        if (hash >= 0) {
          this.hashArray_1[hash] = 0;
          this.presenceArray_1[i] = -1;
        }
      }
       while (!(i === last));
    resetRange(this.keysArray_1, 0, this.length_1);
    var tmp0_safe_receiver = this.valuesArray_1;
    if (tmp0_safe_receiver == null)
      null;
    else {
      resetRange(tmp0_safe_receiver, 0, this.length_1);
    }
    this._size_1 = 0;
    this.length_1 = 0;
    registerModification(this);
  }
  equals(other) {
    var tmp;
    if (other === this) {
      tmp = true;
    } else {
      var tmp_0;
      if (!(other == null) ? isInterface(other, KtMap) : false) {
        tmp_0 = contentEquals_0(this, other);
      } else {
        tmp_0 = false;
      }
      tmp = tmp_0;
    }
    return tmp;
  }
  hashCode() {
    var result = 0;
    var it = this.entriesIterator_or017i_k$();
    while (it.hasNext_bitz1p_k$()) {
      result = result + it.nextHashCode_b13whm_k$() | 0;
    }
    return result;
  }
  toString() {
    var sb = StringBuilder.new_kotlin_text_StringBuilder_wcb3z_k$(2 + imul_0(this._size_1, 3) | 0);
    sb.append_22ad7x_k$('{');
    var i = 0;
    var it = this.entriesIterator_or017i_k$();
    while (it.hasNext_bitz1p_k$()) {
      if (i > 0) {
        sb.append_22ad7x_k$(', ');
      }
      it.nextAppendString_konuli_k$(sb);
      i = i + 1 | 0;
    }
    sb.append_22ad7x_k$('}');
    return sb.toString();
  }
  checkIsMutable_h5js84_k$() {
    if (this.isReadOnly_1)
      throw UnsupportedOperationException.new_kotlin_UnsupportedOperationException_cv3bvm_k$();
  }
  containsEntry_jg6xfi_k$(entry) {
    var index = findKey(this, entry.get_key_18j28a_k$());
    if (index < 0)
      return false;
    return equals(ensureNotNull(this.valuesArray_1)[index], entry.get_value_j01efc_k$());
  }
  containsOtherEntry_yvdc55_k$(entry) {
    return this.containsEntry_jg6xfi_k$(isInterface(entry, Entry) ? entry : THROW_CCE());
  }
  keysIterator_mjslfm_k$() {
    return new KeysItr(this);
  }
  valuesIterator_3ptos0_k$() {
    return new ValuesItr(this);
  }
  entriesIterator_or017i_k$() {
    return new EntriesItr(this);
  }
}
class LinkedHashMap extends HashMap {
  static new_kotlin_collections_LinkedHashMap_ga0any_k$() {
    var $this = this.new_kotlin_collections_HashMap_2a5kxx_k$();
    init_kotlin_collections_LinkedHashMap($this);
    return $this;
  }
  static new_kotlin_collections_LinkedHashMap_31p40q_k$(initialCapacity) {
    var $this = this.new_kotlin_collections_HashMap_5ewlp_k$(initialCapacity);
    init_kotlin_collections_LinkedHashMap($this);
    return $this;
  }
  static new_kotlin_collections_LinkedHashMap_40dkn3_k$(original) {
    var $this = this.new_kotlin_collections_HashMap_gc38m_k$(original);
    init_kotlin_collections_LinkedHashMap($this);
    return $this;
  }
  checkIsMutable_jn1ih0_k$() {
    return this.internalMap_1.checkIsMutable_h5js84_k$();
  }
}
class LinkedHashSet extends HashSet {
  static new_kotlin_collections_LinkedHashSet_ahyf7j_k$() {
    var $this = this.new_kotlin_collections_HashSet_ovxcsm_k$();
    init_kotlin_collections_LinkedHashSet($this);
    return $this;
  }
  static new_kotlin_collections_LinkedHashSet_vuym41_k$(elements) {
    var $this = this.new_kotlin_collections_HashSet_7p4ico_k$(elements);
    init_kotlin_collections_LinkedHashSet($this);
    return $this;
  }
  static new_kotlin_collections_LinkedHashSet_iws7q9_k$(initialCapacity, loadFactor) {
    var $this = this.new_kotlin_collections_HashSet_uopk62_k$(initialCapacity, loadFactor);
    init_kotlin_collections_LinkedHashSet($this);
    return $this;
  }
  static new_kotlin_collections_LinkedHashSet_wmub5z_k$(initialCapacity) {
    return this.new_kotlin_collections_LinkedHashSet_iws7q9_k$(initialCapacity, 1.0);
  }
  checkIsMutable_jn1ih0_k$() {
    return this.internalMap_1.checkIsMutable_h5js84_k$();
  }
}
class Exception extends Error {
  static new_kotlin_Exception_f32mds_k$() {
    var $this = createExternalThis(this, Error, [null]);
    setPropertiesToThrowableInstance($this);
    init_kotlin_Exception($this);
    return $this;
  }
  static new_kotlin_Exception_hsqbop_k$(message) {
    var $this = createExternalThis(this, Error, [message]);
    setPropertiesToThrowableInstance($this, message);
    init_kotlin_Exception($this);
    return $this;
  }
}
class RuntimeException extends Exception {
  static new_kotlin_RuntimeException_29f9zq_k$() {
    var $this = this.new_kotlin_Exception_f32mds_k$();
    init_kotlin_RuntimeException($this);
    return $this;
  }
  static new_kotlin_RuntimeException_xu1s8h_k$(message) {
    var $this = this.new_kotlin_Exception_hsqbop_k$(message);
    init_kotlin_RuntimeException($this);
    return $this;
  }
}
class UnsupportedOperationException extends RuntimeException {
  static new_kotlin_UnsupportedOperationException_cv3bvm_k$() {
    var $this = this.new_kotlin_RuntimeException_29f9zq_k$();
    init_kotlin_UnsupportedOperationException($this);
    return $this;
  }
  static new_kotlin_UnsupportedOperationException_chzcdl_k$(message) {
    var $this = this.new_kotlin_RuntimeException_xu1s8h_k$(message);
    init_kotlin_UnsupportedOperationException($this);
    return $this;
  }
}
class IllegalArgumentException extends RuntimeException {
  static new_kotlin_IllegalArgumentException_pv5o3f_k$() {
    var $this = this.new_kotlin_RuntimeException_29f9zq_k$();
    init_kotlin_IllegalArgumentException($this);
    return $this;
  }
  static new_kotlin_IllegalArgumentException_sfqr8_k$(message) {
    var $this = this.new_kotlin_RuntimeException_xu1s8h_k$(message);
    init_kotlin_IllegalArgumentException($this);
    return $this;
  }
}
class NoSuchElementException extends RuntimeException {
  static new_kotlin_NoSuchElementException_wy3d4q_k$() {
    var $this = this.new_kotlin_RuntimeException_29f9zq_k$();
    init_kotlin_NoSuchElementException($this);
    return $this;
  }
  static new_kotlin_NoSuchElementException_eborbh_k$(message) {
    var $this = this.new_kotlin_RuntimeException_xu1s8h_k$(message);
    init_kotlin_NoSuchElementException($this);
    return $this;
  }
}
class IndexOutOfBoundsException extends RuntimeException {
  static new_kotlin_IndexOutOfBoundsException_cc7xqw_k$() {
    var $this = this.new_kotlin_RuntimeException_29f9zq_k$();
    init_kotlin_IndexOutOfBoundsException($this);
    return $this;
  }
  static new_kotlin_IndexOutOfBoundsException_ddr8db_k$(message) {
    var $this = this.new_kotlin_RuntimeException_xu1s8h_k$(message);
    init_kotlin_IndexOutOfBoundsException($this);
    return $this;
  }
}
class IllegalStateException extends RuntimeException {
  static new_kotlin_IllegalStateException_1wtnp1_k$() {
    var $this = this.new_kotlin_RuntimeException_29f9zq_k$();
    init_kotlin_IllegalStateException($this);
    return $this;
  }
  static new_kotlin_IllegalStateException_w47ei6_k$(message) {
    var $this = this.new_kotlin_RuntimeException_xu1s8h_k$(message);
    init_kotlin_IllegalStateException($this);
    return $this;
  }
}
class ConcurrentModificationException extends RuntimeException {
  static new_kotlin_ConcurrentModificationException_fy07nh_k$() {
    var $this = this.new_kotlin_RuntimeException_29f9zq_k$();
    init_kotlin_ConcurrentModificationException($this);
    return $this;
  }
  static new_kotlin_ConcurrentModificationException_snpq2y_k$(message) {
    var $this = this.new_kotlin_RuntimeException_xu1s8h_k$(message);
    init_kotlin_ConcurrentModificationException($this);
    return $this;
  }
}
class ArithmeticException extends RuntimeException {
  static new_kotlin_ArithmeticException_t7nj4q_k$() {
    var $this = this.new_kotlin_RuntimeException_29f9zq_k$();
    init_kotlin_ArithmeticException($this);
    return $this;
  }
  static new_kotlin_ArithmeticException_y2sjkx_k$(message) {
    var $this = this.new_kotlin_RuntimeException_xu1s8h_k$(message);
    init_kotlin_ArithmeticException($this);
    return $this;
  }
}
class NoWhenBranchMatchedException extends RuntimeException {
  static new_kotlin_NoWhenBranchMatchedException_9ooqm1_k$() {
    var $this = this.new_kotlin_RuntimeException_29f9zq_k$();
    init_kotlin_NoWhenBranchMatchedException($this);
    return $this;
  }
}
class NullPointerException extends RuntimeException {
  static new_kotlin_NullPointerException_q6jd54_k$() {
    var $this = this.new_kotlin_RuntimeException_29f9zq_k$();
    init_kotlin_NullPointerException($this);
    return $this;
  }
}
class ClassCastException extends RuntimeException {
  static new_kotlin_ClassCastException_zhuhe1_k$() {
    var $this = this.new_kotlin_RuntimeException_29f9zq_k$();
    init_kotlin_ClassCastException($this);
    return $this;
  }
}
class KClass {}
class KClassImpl {
  equals(other) {
    var tmp;
    if (other instanceof NothingKClassImpl) {
      tmp = false;
    } else {
      if (other instanceof KClassImpl) {
        tmp = (equals(this.get_jClass_i6cf5d_k$(), other.get_jClass_i6cf5d_k$()) && this.get_simpleName_r6f8py_k$() == other.get_simpleName_r6f8py_k$());
      } else {
        tmp = false;
      }
    }
    return tmp;
  }
  hashCode() {
    var tmp0_safe_receiver = this.get_simpleName_r6f8py_k$();
    var tmp1_elvis_lhs = tmp0_safe_receiver == null ? null : getStringHashCode(tmp0_safe_receiver);
    return tmp1_elvis_lhs == null ? 0 : tmp1_elvis_lhs;
  }
  toString() {
    return 'class ' + this.get_simpleName_r6f8py_k$();
  }
}
class PrimitiveKClassImpl extends KClassImpl {
  constructor(jClass, simpleName, isInstanceFunction) {
    super();
    this.jClass_1 = jClass;
    this.simpleName_1 = simpleName;
    this.isInstanceFunction_1 = isInstanceFunction;
  }
  get_jClass_i6cf5d_k$() {
    return this.jClass_1;
  }
  get_simpleName_r6f8py_k$() {
    return this.simpleName_1;
  }
}
class NothingKClassImpl extends KClassImpl {
  constructor() {
    NothingKClassImpl_instance = null;
    super();
    NothingKClassImpl_instance = this;
    this.simpleName_1 = 'Nothing';
  }
  get_simpleName_r6f8py_k$() {
    return this.simpleName_1;
  }
  get_jClass_i6cf5d_k$() {
    throw UnsupportedOperationException.new_kotlin_UnsupportedOperationException_chzcdl_k$("There's no native JS class for Nothing type");
  }
  equals(other) {
    return other === this;
  }
  hashCode() {
    return 0;
  }
}
class SimpleKClassImpl extends KClassImpl {
  constructor(jClass) {
    super();
    this.jClass_1 = jClass;
    var tmp = this;
    var tmp0_safe_receiver = this.jClass_1.$metadata$;
    tmp.simpleName_1 = tmp0_safe_receiver == null ? null : tmp0_safe_receiver.simpleName;
  }
  get_jClass_i6cf5d_k$() {
    return this.jClass_1;
  }
  get_simpleName_r6f8py_k$() {
    return this.simpleName_1;
  }
}
class KProperty1 {}
class PrimitiveClasses {
  constructor() {
    PrimitiveClasses_instance = this;
    var tmp = this;
    var tmp_0 = Object;
    tmp.anyClass = new PrimitiveKClassImpl(tmp_0, 'Any', PrimitiveClasses$anyClass$lambda);
    var tmp_1 = this;
    var tmp_2 = Number;
    tmp_1.numberClass = new PrimitiveKClassImpl(tmp_2, 'Number', PrimitiveClasses$numberClass$lambda);
    this.nothingClass = NothingKClassImpl_getInstance();
    var tmp_3 = this;
    var tmp_4 = Boolean;
    tmp_3.booleanClass = new PrimitiveKClassImpl(tmp_4, 'Boolean', PrimitiveClasses$booleanClass$lambda);
    var tmp_5 = this;
    var tmp_6 = Number;
    tmp_5.byteClass = new PrimitiveKClassImpl(tmp_6, 'Byte', PrimitiveClasses$byteClass$lambda);
    var tmp_7 = this;
    var tmp_8 = Number;
    tmp_7.shortClass = new PrimitiveKClassImpl(tmp_8, 'Short', PrimitiveClasses$shortClass$lambda);
    var tmp_9 = this;
    var tmp_10 = Number;
    tmp_9.intClass = new PrimitiveKClassImpl(tmp_10, 'Int', PrimitiveClasses$intClass$lambda);
    var tmp_11 = this;
    var tmp_12 = Long;
    tmp_11.longClass = new PrimitiveKClassImpl(tmp_12, 'Long', PrimitiveClasses$longClass$lambda);
    var tmp_13 = this;
    var tmp_14 = Number;
    tmp_13.floatClass = new PrimitiveKClassImpl(tmp_14, 'Float', PrimitiveClasses$floatClass$lambda);
    var tmp_15 = this;
    var tmp_16 = Number;
    tmp_15.doubleClass = new PrimitiveKClassImpl(tmp_16, 'Double', PrimitiveClasses$doubleClass$lambda);
    var tmp_17 = this;
    var tmp_18 = Array;
    tmp_17.arrayClass = new PrimitiveKClassImpl(tmp_18, 'Array', PrimitiveClasses$arrayClass$lambda);
    var tmp_19 = this;
    var tmp_20 = String;
    tmp_19.stringClass = new PrimitiveKClassImpl(tmp_20, 'String', PrimitiveClasses$stringClass$lambda);
    var tmp_21 = this;
    var tmp_22 = Error;
    tmp_21.throwableClass = new PrimitiveKClassImpl(tmp_22, 'Throwable', PrimitiveClasses$throwableClass$lambda);
    var tmp_23 = this;
    var tmp_24 = Array;
    tmp_23.booleanArrayClass = new PrimitiveKClassImpl(tmp_24, 'BooleanArray', PrimitiveClasses$booleanArrayClass$lambda);
    var tmp_25 = this;
    var tmp_26 = Uint16Array;
    tmp_25.charArrayClass = new PrimitiveKClassImpl(tmp_26, 'CharArray', PrimitiveClasses$charArrayClass$lambda);
    var tmp_27 = this;
    var tmp_28 = Int8Array;
    tmp_27.byteArrayClass = new PrimitiveKClassImpl(tmp_28, 'ByteArray', PrimitiveClasses$byteArrayClass$lambda);
    var tmp_29 = this;
    var tmp_30 = Int16Array;
    tmp_29.shortArrayClass = new PrimitiveKClassImpl(tmp_30, 'ShortArray', PrimitiveClasses$shortArrayClass$lambda);
    var tmp_31 = this;
    var tmp_32 = Int32Array;
    tmp_31.intArrayClass = new PrimitiveKClassImpl(tmp_32, 'IntArray', PrimitiveClasses$intArrayClass$lambda);
    var tmp_33 = this;
    var tmp_34 = typeof BigInt === 'undefined' ? VOID : BigInt;
    tmp_33.bigIntClass = new PrimitiveKClassImpl(tmp_34, 'BigInt', PrimitiveClasses$bigintClass$lambda);
    var tmp_35 = this;
    var tmp_36 = Array;
    tmp_35.longArrayClass = new PrimitiveKClassImpl(tmp_36, 'LongArray', PrimitiveClasses$longArrayClass$lambda);
    var tmp_37 = this;
    var tmp_38 = Float32Array;
    tmp_37.floatArrayClass = new PrimitiveKClassImpl(tmp_38, 'FloatArray', PrimitiveClasses$floatArrayClass$lambda);
    var tmp_39 = this;
    var tmp_40 = Float64Array;
    tmp_39.doubleArrayClass = new PrimitiveKClassImpl(tmp_40, 'DoubleArray', PrimitiveClasses$doubleArrayClass$lambda);
  }
  get_anyClass_x0jl4l_k$() {
    return this.anyClass;
  }
  get_numberClass_pnym9y_k$() {
    return this.numberClass;
  }
  get_nothingClass_7ivpcc_k$() {
    return this.nothingClass;
  }
  get_booleanClass_d285fr_k$() {
    return this.booleanClass;
  }
  get_byteClass_pu7s61_k$() {
    return this.byteClass;
  }
  get_shortClass_5ajsv9_k$() {
    return this.shortClass;
  }
  get_intClass_mw4y9a_k$() {
    return this.intClass;
  }
  get_longClass_a79cj7_k$() {
    return this.longClass;
  }
  get_floatClass_xlwq2t_k$() {
    return this.floatClass;
  }
  get_doubleClass_dahzcy_k$() {
    return this.doubleClass;
  }
  get_arrayClass_udg0fc_k$() {
    return this.arrayClass;
  }
  get_stringClass_bik2gy_k$() {
    return this.stringClass;
  }
  get_throwableClass_ee1a8x_k$() {
    return this.throwableClass;
  }
  get_booleanArrayClass_lnbwea_k$() {
    return this.booleanArrayClass;
  }
  get_charArrayClass_7lhfoe_k$() {
    return this.charArrayClass;
  }
  get_byteArrayClass_57my8g_k$() {
    return this.byteArrayClass;
  }
  get_shortArrayClass_c1p7wy_k$() {
    return this.shortArrayClass;
  }
  get_intArrayClass_h44pbv_k$() {
    return this.intArrayClass;
  }
  get_bigIntClass_d3z5a8_k$() {
    return this.bigIntClass;
  }
  get_longArrayClass_v379a4_k$() {
    return this.longArrayClass;
  }
  get_floatArrayClass_qngmha_k$() {
    return this.floatArrayClass;
  }
  get_doubleArrayClass_84hee1_k$() {
    return this.doubleArrayClass;
  }
  functionClass(arity) {
    var tmp0_elvis_lhs = get_functionClasses()[arity];
    var tmp;
    if (tmp0_elvis_lhs == null) {
      var tmp_0 = Function;
      var tmp_1 = 'Function' + arity;
      var result = new PrimitiveKClassImpl(tmp_0, tmp_1, PrimitiveClasses$functionClass$lambda(arity));
      get_functionClasses()[arity] = result;
      tmp = result;
    } else {
      tmp = tmp0_elvis_lhs;
    }
    return tmp;
  }
}
class Companion_4 {
  valueOf_fa4488_k$(category) {
    var tmp;
    if (0 <= category ? category <= 16 : false) {
      tmp = get_entries().get_c1px32_k$(category);
    } else if (18 <= category ? category <= 30 : false) {
      tmp = get_entries().get_c1px32_k$(category - 1 | 0);
    } else {
      throw IllegalArgumentException.new_kotlin_IllegalArgumentException_sfqr8_k$('Category #' + category + ' is not defined.');
    }
    return tmp;
  }
}
class CharCategory extends Enum {
  constructor(name, ordinal, value, code) {
    super(name, ordinal);
    this.value_1 = value;
    this.code_1 = code;
  }
}
class StringBuilder {
  constructor(content) {
    return new.target.new_kotlin_text_StringBuilder_7at1nh_k$(content);
  }
  static new_kotlin_text_StringBuilder_7at1nh_k$(content) {
    var $this = createThis(this);
    $this.string_1 = content;
    return $this;
  }
  static new_kotlin_text_StringBuilder_wcb3z_k$(capacity) {
    return this.new_kotlin_text_StringBuilder_u46mrb_k$();
  }
  static new_kotlin_text_StringBuilder_u46mrb_k$() {
    return this.new_kotlin_text_StringBuilder_7at1nh_k$('');
  }
  get_length_g42xv3_k$() {
    return this.string_1.length;
  }
  get_kdzpvg_k$(index) {
    var this_0 = this.string_1;
    var tmp;
    if (0 <= index ? index <= (charSequenceLength(this_0) - 1 | 0) : false) {
      tmp = charSequenceGet(this_0, index);
    } else {
      throw IndexOutOfBoundsException.new_kotlin_IndexOutOfBoundsException_ddr8db_k$('index: ' + index + ', length: ' + this.get_length_g42xv3_k$() + '}');
    }
    return tmp;
  }
  subSequence_hm5hnj_k$(startIndex, endIndex) {
    return substring(this.string_1, startIndex, endIndex);
  }
  append_58al37_k$(value) {
    this.string_1 = this.string_1 + toString(value);
    return this;
  }
  append_jgojdo_k$(value) {
    this.string_1 = this.string_1 + toString_0(value);
    return this;
  }
  append_xdc1zw_k$(value, startIndex, endIndex) {
    return this.appendRange_arc5oa_k$(value == null ? 'null' : value, startIndex, endIndex);
  }
  append_t8pm91_k$(value) {
    this.string_1 = this.string_1 + toString_0(value);
    return this;
  }
  append_uppzia_k$(value) {
    return this.append_22ad7x_k$(value.toString());
  }
  append_22ad7x_k$(value) {
    var tmp = this;
    var tmp_0 = this.string_1;
    tmp.string_1 = tmp_0 + (value == null ? 'null' : value);
    return this;
  }
  toString() {
    return this.string_1;
  }
  deleteAt_mq1vvq_k$(index) {
    Companion_instance_6.checkElementIndex_s0yg86_k$(index, this.get_length_g42xv3_k$());
    this.string_1 = substring(this.string_1, 0, index) + substring_0(this.string_1, index + 1 | 0);
    return this;
  }
  appendRange_arc5oa_k$(value, startIndex, endIndex) {
    var stringCsq = toString_1(value);
    Companion_instance_6.checkBoundsIndexes_tsopv1_k$(startIndex, endIndex, stringCsq.length);
    this.string_1 = this.string_1 + substring(stringCsq, startIndex, endIndex);
    return this;
  }
}
class Companion_5 {
  constructor() {
    Companion_instance_5 = this;
    this.patternEscape_1 = new RegExp('[\\\\^$*+?.()|[\\]{}]', 'g');
    this.replacementEscape_1 = new RegExp('[\\\\$]', 'g');
    this.nativeReplacementEscape_1 = new RegExp('\\$', 'g');
  }
  escape_984trb_k$(literal) {
    var pattern = this.patternEscape_1;
    return literal.replace(pattern, '\\$&');
  }
  nativeEscapeReplacement_5elzqg_k$(literal) {
    var pattern = this.nativeReplacementEscape_1;
    return literal.replace(pattern, '$$$$');
  }
}
class Regex {
  constructor(pattern, options) {
    return new.target.new_kotlin_text_Regex_w1mv1w_k$(pattern, options);
  }
  static new_kotlin_text_Regex_w1mv1w_k$(pattern, options) {
    Companion_getInstance_5();
    var $this = createThis(this);
    $this.pattern_1 = pattern;
    $this.options_1 = toSet_0(options);
    $this.nativePattern_1 = new RegExp(pattern, toFlags(options, 'gu'));
    $this.nativeStickyPattern_1 = null;
    $this.nativeMatchesEntirePattern_1 = null;
    return $this;
  }
  static new_kotlin_text_Regex_acuq4a_k$(pattern) {
    Companion_getInstance_5();
    return this.new_kotlin_text_Regex_w1mv1w_k$(pattern, emptySet());
  }
  toString() {
    return this.nativePattern_1.toString();
  }
}
class sam$kotlin_Comparator$0 {
  constructor(function_0) {
    this.function_1 = function_0;
  }
  compare_bczr_k$(a, b) {
    return this.function_1(a, b);
  }
  compare(a, b) {
    return this.compare_bczr_k$(a, b);
  }
  getFunctionDelegate_jtodtf_k$() {
    return this.function_1;
  }
  equals(other) {
    var tmp;
    if (!(other == null) ? isInterface(other, Comparator) : false) {
      var tmp_0;
      if (!(other == null) ? isInterface(other, FunctionAdapter) : false) {
        tmp_0 = equals(this.getFunctionDelegate_jtodtf_k$(), other.getFunctionDelegate_jtodtf_k$());
      } else {
        tmp_0 = false;
      }
      tmp = tmp_0;
    } else {
      tmp = false;
    }
    return tmp;
  }
  hashCode() {
    return hashCode_0(this.getFunctionDelegate_jtodtf_k$());
  }
}
class IteratorImpl_0 {
  constructor($outer, $box) {
    boxApply(this, $box);
    this.$this_1 = $outer;
    this.index_1 = 0;
  }
  hasNext_bitz1p_k$() {
    return this.index_1 < this.$this_1.get_size_woubt6_k$();
  }
  next_20eer_k$() {
    if (!this.hasNext_bitz1p_k$())
      throw NoSuchElementException.new_kotlin_NoSuchElementException_wy3d4q_k$();
    var _unary__edvuaz = this.index_1;
    this.index_1 = _unary__edvuaz + 1 | 0;
    return this.$this_1.get_c1px32_k$(_unary__edvuaz);
  }
}
class ListIteratorImpl_0 extends IteratorImpl_0 {
  constructor($outer, index, $box) {
    if ($box === VOID)
      $box = {};
    $box.$this_2 = $outer;
    super($outer, $box);
    Companion_instance_6.checkPositionIndex_w4k0on_k$(index, this.$this_2.get_size_woubt6_k$());
    this.index_1 = index;
  }
  hasPrevious_qh0629_k$() {
    return this.index_1 > 0;
  }
  nextIndex_jshxun_k$() {
    return this.index_1;
  }
  previous_l2dfd5_k$() {
    if (!this.hasPrevious_qh0629_k$())
      throw NoSuchElementException.new_kotlin_NoSuchElementException_wy3d4q_k$();
    this.index_1 = this.index_1 - 1 | 0;
    return this.$this_2.get_c1px32_k$(this.index_1);
  }
  previousIndex_4qtyw5_k$() {
    return this.index_1 - 1 | 0;
  }
}
class Companion_6 {
  constructor() {
    this.maxArraySize_1 = 2147483639;
  }
  checkElementIndex_s0yg86_k$(index, size) {
    if (index < 0 || index >= size) {
      throw IndexOutOfBoundsException.new_kotlin_IndexOutOfBoundsException_ddr8db_k$('index: ' + index + ', size: ' + size);
    }
  }
  checkPositionIndex_w4k0on_k$(index, size) {
    if (index < 0 || index > size) {
      throw IndexOutOfBoundsException.new_kotlin_IndexOutOfBoundsException_ddr8db_k$('index: ' + index + ', size: ' + size);
    }
  }
  checkRangeIndexes_mmy49x_k$(fromIndex, toIndex, size) {
    if (fromIndex < 0 || toIndex > size) {
      throw IndexOutOfBoundsException.new_kotlin_IndexOutOfBoundsException_ddr8db_k$('fromIndex: ' + fromIndex + ', toIndex: ' + toIndex + ', size: ' + size);
    }
    if (fromIndex > toIndex) {
      throw IllegalArgumentException.new_kotlin_IllegalArgumentException_sfqr8_k$('fromIndex: ' + fromIndex + ' > toIndex: ' + toIndex);
    }
  }
  checkBoundsIndexes_tsopv1_k$(startIndex, endIndex, size) {
    if (startIndex < 0 || endIndex > size) {
      throw IndexOutOfBoundsException.new_kotlin_IndexOutOfBoundsException_ddr8db_k$('startIndex: ' + startIndex + ', endIndex: ' + endIndex + ', size: ' + size);
    }
    if (startIndex > endIndex) {
      throw IllegalArgumentException.new_kotlin_IllegalArgumentException_sfqr8_k$('startIndex: ' + startIndex + ' > endIndex: ' + endIndex);
    }
  }
  newCapacity_k5ozfy_k$(oldCapacity, minCapacity) {
    var newCapacity = oldCapacity + (oldCapacity >> 1) | 0;
    if ((newCapacity - minCapacity | 0) < 0)
      newCapacity = minCapacity;
    if ((newCapacity - 2147483639 | 0) > 0)
      newCapacity = minCapacity > 2147483639 ? 2147483647 : 2147483639;
    return newCapacity;
  }
  orderedHashCode_srkix_k$(c) {
    var hashCode = 1;
    var _iterator__ex2g4s = c.iterator_jk1svi_k$();
    while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
      var e = _iterator__ex2g4s.next_20eer_k$();
      var tmp = imul_0(31, hashCode);
      var tmp1_elvis_lhs = e == null ? null : hashCode_0(e);
      hashCode = tmp + (tmp1_elvis_lhs == null ? 0 : tmp1_elvis_lhs) | 0;
    }
    return hashCode;
  }
  orderedEquals_jt170c_k$(c, other) {
    if (!(c.get_size_woubt6_k$() === other.get_size_woubt6_k$()))
      return false;
    var otherIterator = other.iterator_jk1svi_k$();
    var _iterator__ex2g4s = c.iterator_jk1svi_k$();
    while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
      var elem = _iterator__ex2g4s.next_20eer_k$();
      var elemOther = otherIterator.next_20eer_k$();
      if (!equals(elem, elemOther)) {
        return false;
      }
    }
    return true;
  }
}
class AbstractList extends AbstractCollection {
  static new_kotlin_collections_AbstractList_ccp2qg_k$() {
    return this.new_kotlin_collections_AbstractCollection_s1tlv0_k$();
  }
  iterator_jk1svi_k$() {
    return new IteratorImpl_0(this);
  }
  indexOf_si1fv9_k$(element) {
    var tmp$ret$0;
    $l$block: {
      var index = 0;
      var _iterator__ex2g4s = this.iterator_jk1svi_k$();
      while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
        var item = _iterator__ex2g4s.next_20eer_k$();
        if (equals(item, element)) {
          tmp$ret$0 = index;
          break $l$block;
        }
        index = index + 1 | 0;
      }
      tmp$ret$0 = -1;
    }
    return tmp$ret$0;
  }
  listIterator_70e65o_k$(index) {
    return new ListIteratorImpl_0(this, index);
  }
  equals(other) {
    if (other === this)
      return true;
    if (!(!(other == null) ? isInterface(other, KtList) : false))
      return false;
    return Companion_instance_6.orderedEquals_jt170c_k$(this, other);
  }
  hashCode() {
    return Companion_instance_6.orderedHashCode_srkix_k$(this);
  }
}
class AbstractMap$keys$1$iterator$1 {
  constructor($entryIterator) {
    this.$entryIterator_1 = $entryIterator;
  }
  hasNext_bitz1p_k$() {
    return this.$entryIterator_1.hasNext_bitz1p_k$();
  }
  next_20eer_k$() {
    return this.$entryIterator_1.next_20eer_k$().get_key_18j28a_k$();
  }
}
class AbstractMap$values$1$iterator$1 {
  constructor($entryIterator) {
    this.$entryIterator_1 = $entryIterator;
  }
  hasNext_bitz1p_k$() {
    return this.$entryIterator_1.hasNext_bitz1p_k$();
  }
  next_20eer_k$() {
    return this.$entryIterator_1.next_20eer_k$().get_value_j01efc_k$();
  }
}
class Companion_7 {}
class AbstractSet extends AbstractCollection {
  static new_kotlin_collections_AbstractSet_l10baj_k$($box) {
    return this.new_kotlin_collections_AbstractCollection_s1tlv0_k$($box);
  }
  equals(other) {
    if (other === this)
      return true;
    if (!(!(other == null) ? isInterface(other, KtSet) : false))
      return false;
    return Companion_instance_8.setEquals_mjzluv_k$(this, other);
  }
  hashCode() {
    return Companion_instance_8.unorderedHashCode_8c2ypq_k$(this);
  }
}
class AbstractMap$keys$1 extends AbstractSet {
  constructor(this$0) {
    return new.target.new_kotlin_collections_AbstractMap__no_name_provided__tjdmmj_k$(this$0);
  }
  static new_kotlin_collections_AbstractMap__no_name_provided__tjdmmj_k$(this$0, $box) {
    if ($box === VOID)
      $box = {};
    $box.this$0__1 = this$0;
    return this.new_kotlin_collections_AbstractSet_l10baj_k$($box);
  }
  contains_vbgn2f_k$(element) {
    return this.this$0__1.containsKey_aw81wo_k$(element);
  }
  contains_aljjnj_k$(element) {
    if (!true)
      return false;
    return this.contains_vbgn2f_k$(element);
  }
  iterator_jk1svi_k$() {
    var entryIterator = this.this$0__1.get_entries_p20ztl_k$().iterator_jk1svi_k$();
    return new AbstractMap$keys$1$iterator$1(entryIterator);
  }
  get_size_woubt6_k$() {
    return this.this$0__1.get_size_woubt6_k$();
  }
}
class AbstractMap$values$1 extends AbstractCollection {
  constructor(this$0) {
    return new.target.new_kotlin_collections_AbstractMap__no_name_provided__g3sttz_k$(this$0);
  }
  static new_kotlin_collections_AbstractMap__no_name_provided__g3sttz_k$(this$0, $box) {
    if ($box === VOID)
      $box = {};
    $box.this$0__1 = this$0;
    return this.new_kotlin_collections_AbstractCollection_s1tlv0_k$($box);
  }
  contains_m22g8e_k$(element) {
    return this.this$0__1.containsValue_yf2ykl_k$(element);
  }
  contains_aljjnj_k$(element) {
    if (!true)
      return false;
    return this.contains_m22g8e_k$(element);
  }
  iterator_jk1svi_k$() {
    var entryIterator = this.this$0__1.get_entries_p20ztl_k$().iterator_jk1svi_k$();
    return new AbstractMap$values$1$iterator$1(entryIterator);
  }
  get_size_woubt6_k$() {
    return this.this$0__1.get_size_woubt6_k$();
  }
}
class Companion_8 {
  unorderedHashCode_8c2ypq_k$(c) {
    var hashCode = 0;
    var _iterator__ex2g4s = c.iterator_jk1svi_k$();
    while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
      var element = _iterator__ex2g4s.next_20eer_k$();
      var tmp = hashCode;
      var tmp1_elvis_lhs = element == null ? null : hashCode_0(element);
      hashCode = tmp + (tmp1_elvis_lhs == null ? 0 : tmp1_elvis_lhs) | 0;
    }
    return hashCode;
  }
  setEquals_mjzluv_k$(c, other) {
    if (!(c.get_size_woubt6_k$() === other.get_size_woubt6_k$()))
      return false;
    return c.containsAll_bwkf3g_k$(other);
  }
}
class EmptyList {
  constructor() {
    EmptyList_instance = this;
    this.serialVersionUID_1 = new Long(-1478467534, -1720727600);
  }
  equals(other) {
    var tmp;
    if (!(other == null) ? isInterface(other, KtList) : false) {
      tmp = other.isEmpty_y1axqb_k$();
    } else {
      tmp = false;
    }
    return tmp;
  }
  hashCode() {
    return 1;
  }
  toString() {
    return '[]';
  }
  get_size_woubt6_k$() {
    return 0;
  }
  isEmpty_y1axqb_k$() {
    return true;
  }
  contains_a7ux40_k$(element) {
    return false;
  }
  contains_aljjnj_k$(element) {
    if (!false)
      return false;
    var tmp;
    if (false) {
      tmp = element;
    } else {
      tmp = THROW_CCE();
    }
    return this.contains_a7ux40_k$(tmp);
  }
  get_c1px32_k$(index) {
    throw IndexOutOfBoundsException.new_kotlin_IndexOutOfBoundsException_ddr8db_k$("Empty list doesn't contain element at index " + index + '.');
  }
  indexOf_31ms1i_k$(element) {
    return -1;
  }
  indexOf_si1fv9_k$(element) {
    if (!false)
      return -1;
    var tmp;
    if (false) {
      tmp = element;
    } else {
      tmp = THROW_CCE();
    }
    return this.indexOf_31ms1i_k$(tmp);
  }
  iterator_jk1svi_k$() {
    return EmptyIterator_instance;
  }
  listIterator_70e65o_k$(index) {
    if (!(index === 0))
      throw IndexOutOfBoundsException.new_kotlin_IndexOutOfBoundsException_ddr8db_k$('Index: ' + index);
    return EmptyIterator_instance;
  }
}
class EmptyIterator {
  hasNext_bitz1p_k$() {
    return false;
  }
  hasPrevious_qh0629_k$() {
    return false;
  }
  nextIndex_jshxun_k$() {
    return 0;
  }
  previousIndex_4qtyw5_k$() {
    return -1;
  }
  next_20eer_k$() {
    throw NoSuchElementException.new_kotlin_NoSuchElementException_wy3d4q_k$();
  }
  previous_l2dfd5_k$() {
    throw NoSuchElementException.new_kotlin_NoSuchElementException_wy3d4q_k$();
  }
}
class IndexedValue {
  constructor(index, value) {
    this.index_1 = index;
    this.value_1 = value;
  }
  component1_7eebsc_k$() {
    return this.index_1;
  }
  component2_7eebsb_k$() {
    return this.value_1;
  }
  toString() {
    return 'IndexedValue(index=' + this.index_1 + ', value=' + toString_0(this.value_1) + ')';
  }
  hashCode() {
    var result = this.index_1;
    result = imul_0(result, 31) + (this.value_1 == null ? 0 : hashCode_0(this.value_1)) | 0;
    return result;
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof IndexedValue))
      return false;
    if (!(this.index_1 === other.index_1))
      return false;
    if (!equals(this.value_1, other.value_1))
      return false;
    return true;
  }
}
class IndexingIterable {
  constructor(iteratorFactory) {
    this.iteratorFactory_1 = iteratorFactory;
  }
  iterator_jk1svi_k$() {
    return new IndexingIterator(this.iteratorFactory_1());
  }
}
class IndexingIterator {
  constructor(iterator) {
    this.iterator_1 = iterator;
    this.index_1 = 0;
  }
  hasNext_bitz1p_k$() {
    return this.iterator_1.hasNext_bitz1p_k$();
  }
  next_20eer_k$() {
    var _unary__edvuaz = this.index_1;
    this.index_1 = _unary__edvuaz + 1 | 0;
    return new IndexedValue(checkIndexOverflow(_unary__edvuaz), this.iterator_1.next_20eer_k$());
  }
}
class EmptyMap {
  constructor() {
    EmptyMap_instance = this;
    this.serialVersionUID_1 = new Long(-888910638, 1920087921);
  }
  equals(other) {
    var tmp;
    if (!(other == null) ? isInterface(other, KtMap) : false) {
      tmp = other.isEmpty_y1axqb_k$();
    } else {
      tmp = false;
    }
    return tmp;
  }
  hashCode() {
    return 0;
  }
  toString() {
    return '{}';
  }
  get_size_woubt6_k$() {
    return 0;
  }
  isEmpty_y1axqb_k$() {
    return true;
  }
  containsKey_v2r3nj_k$(key) {
    return false;
  }
  containsKey_aw81wo_k$(key) {
    if (!true)
      return false;
    return this.containsKey_v2r3nj_k$(key);
  }
  get_eccq09_k$(key) {
    return null;
  }
  get_wei43m_k$(key) {
    if (!true)
      return null;
    return this.get_eccq09_k$(key);
  }
  get_entries_p20ztl_k$() {
    return EmptySet_getInstance();
  }
  get_keys_wop4xp_k$() {
    return EmptySet_getInstance();
  }
  get_values_ksazhn_k$() {
    return EmptyList_getInstance();
  }
}
class IntIterator {
  next_20eer_k$() {
    return this.nextInt_ujorgc_k$();
  }
}
class ReversedList$listIterator$1 {
  constructor(this$0, $index) {
    this.this$0__1 = this$0;
    this.delegateIterator_1 = this$0.delegate_1.listIterator_70e65o_k$(reversePositionIndex(this$0, $index));
  }
  hasNext_bitz1p_k$() {
    return this.delegateIterator_1.hasPrevious_qh0629_k$();
  }
  hasPrevious_qh0629_k$() {
    return this.delegateIterator_1.hasNext_bitz1p_k$();
  }
  next_20eer_k$() {
    return this.delegateIterator_1.previous_l2dfd5_k$();
  }
  nextIndex_jshxun_k$() {
    return reverseIteratorIndex(this.this$0__1, this.delegateIterator_1.previousIndex_4qtyw5_k$());
  }
  previous_l2dfd5_k$() {
    return this.delegateIterator_1.next_20eer_k$();
  }
  previousIndex_4qtyw5_k$() {
    return reverseIteratorIndex(this.this$0__1, this.delegateIterator_1.nextIndex_jshxun_k$());
  }
  remove_ldkf9o_k$() {
    return this.delegateIterator_1.remove_ldkf9o_k$();
  }
}
class ReversedList extends AbstractMutableList {
  constructor(delegate) {
    return new.target.new_kotlin_collections_ReversedList_nxg1ju_k$(delegate);
  }
  static new_kotlin_collections_ReversedList_nxg1ju_k$(delegate) {
    var $this = this.new_kotlin_collections_AbstractMutableList_ddn594_k$();
    $this.delegate_1 = delegate;
    return $this;
  }
  get_size_woubt6_k$() {
    return this.delegate_1.get_size_woubt6_k$();
  }
  get_c1px32_k$(index) {
    return this.delegate_1.get_c1px32_k$(reverseElementIndex(this, index));
  }
  clear_j9egeb_k$() {
    return this.delegate_1.clear_j9egeb_k$();
  }
  removeAt_6niowx_k$(index) {
    return this.delegate_1.removeAt_6niowx_k$(reverseElementIndex(this, index));
  }
  set_9t5s9l_k$(index, element) {
    return this.delegate_1.set_82063s_k$(reverseElementIndex(this, index), element);
  }
  set_82063s_k$(index, element) {
    return this.set_9t5s9l_k$(index, element);
  }
  add_gaf1mg_k$(index, element) {
    this.delegate_1.add_dl6gt3_k$(reversePositionIndex(this, index), element);
  }
  add_dl6gt3_k$(index, element) {
    return this.add_gaf1mg_k$(index, element);
  }
  iterator_jk1svi_k$() {
    return this.listIterator_70e65o_k$(0);
  }
  listIterator_70e65o_k$(index) {
    return new ReversedList$listIterator$1(this, index);
  }
}
class TakeWhileSequence$iterator$1 {
  constructor(this$0) {
    this.this$0__1 = this$0;
    this.iterator_1 = this$0.sequence_1.iterator_jk1svi_k$();
    this.nextState_1 = -1;
    this.nextItem_1 = null;
  }
  next_20eer_k$() {
    if (this.nextState_1 === -1) {
      calcNext(this);
    }
    if (this.nextState_1 === 0)
      throw NoSuchElementException.new_kotlin_NoSuchElementException_wy3d4q_k$();
    var result = this.nextItem_1;
    this.nextItem_1 = null;
    this.nextState_1 = -1;
    return result;
  }
  hasNext_bitz1p_k$() {
    if (this.nextState_1 === -1) {
      calcNext(this);
    }
    return this.nextState_1 === 1;
  }
}
class TakeWhileSequence {
  constructor(sequence, predicate) {
    this.sequence_1 = sequence;
    this.predicate_1 = predicate;
  }
  iterator_jk1svi_k$() {
    return new TakeWhileSequence$iterator$1(this);
  }
}
class EmptySequence {
  iterator_jk1svi_k$() {
    return EmptyIterator_instance;
  }
}
class GeneratorSequence$iterator$1 {
  constructor(this$0) {
    this.this$0__1 = this$0;
    this.nextItem_1 = null;
    this.nextState_1 = -2;
  }
  next_20eer_k$() {
    if (this.nextState_1 < 0) {
      calcNext_0(this);
    }
    if (this.nextState_1 === 0)
      throw NoSuchElementException.new_kotlin_NoSuchElementException_wy3d4q_k$();
    var tmp = this.nextItem_1;
    var result = !(tmp == null) ? tmp : THROW_CCE();
    this.nextState_1 = -1;
    return result;
  }
  hasNext_bitz1p_k$() {
    if (this.nextState_1 < 0) {
      calcNext_0(this);
    }
    return this.nextState_1 === 1;
  }
}
class GeneratorSequence {
  constructor(getInitialValue, getNextValue) {
    this.getInitialValue_1 = getInitialValue;
    this.getNextValue_1 = getNextValue;
  }
  iterator_jk1svi_k$() {
    return new GeneratorSequence$iterator$1(this);
  }
}
class EmptySet {
  constructor() {
    EmptySet_instance = this;
    this.serialVersionUID_1 = new Long(1993859828, 793161749);
  }
  equals(other) {
    var tmp;
    if (!(other == null) ? isInterface(other, KtSet) : false) {
      tmp = other.isEmpty_y1axqb_k$();
    } else {
      tmp = false;
    }
    return tmp;
  }
  hashCode() {
    return 0;
  }
  toString() {
    return '[]';
  }
  get_size_woubt6_k$() {
    return 0;
  }
  isEmpty_y1axqb_k$() {
    return true;
  }
  contains_a7ux40_k$(element) {
    return false;
  }
  contains_aljjnj_k$(element) {
    if (!false)
      return false;
    var tmp;
    if (false) {
      tmp = element;
    } else {
      tmp = THROW_CCE();
    }
    return this.contains_a7ux40_k$(tmp);
  }
  containsAll_4yme17_k$(elements) {
    return elements.isEmpty_y1axqb_k$();
  }
  containsAll_bwkf3g_k$(elements) {
    return this.containsAll_4yme17_k$(elements);
  }
  iterator_jk1svi_k$() {
    return EmptyIterator_instance;
  }
}
class EnumEntriesList extends AbstractList {
  constructor(entries) {
    return new.target.new_kotlin_enums_EnumEntriesList_dxc840_k$(entries);
  }
  static new_kotlin_enums_EnumEntriesList_dxc840_k$(entries) {
    var $this = this.new_kotlin_collections_AbstractList_ccp2qg_k$();
    $this.entries_1 = entries;
    return $this;
  }
  get_size_woubt6_k$() {
    return this.entries_1.length;
  }
  get_c1px32_k$(index) {
    Companion_instance_6.checkElementIndex_s0yg86_k$(index, this.entries_1.length);
    return this.entries_1[index];
  }
  contains_qvgeh3_k$(element) {
    if (element === null)
      return false;
    var target = getOrNull_0(this.entries_1, element.ordinal_1);
    return target === element;
  }
  contains_aljjnj_k$(element) {
    if (!(element instanceof Enum))
      return false;
    return this.contains_qvgeh3_k$(element instanceof Enum ? element : THROW_CCE());
  }
  indexOf_cbd19f_k$(element) {
    if (element === null)
      return -1;
    var ordinal = element.ordinal_1;
    var target = getOrNull_0(this.entries_1, ordinal);
    return target === element ? ordinal : -1;
  }
  indexOf_si1fv9_k$(element) {
    if (!(element instanceof Enum))
      return -1;
    return this.indexOf_cbd19f_k$(element instanceof Enum ? element : THROW_CCE());
  }
}
class Companion_9 {
  constructor() {
    Companion_instance_9 = this;
    this.EMPTY_1 = new IntRange(1, 0);
  }
}
class IntProgression {
  constructor(start, endInclusive, step) {
    if (step === 0)
      throw IllegalArgumentException.new_kotlin_IllegalArgumentException_sfqr8_k$('Step must be non-zero.');
    if (step === -2147483648)
      throw IllegalArgumentException.new_kotlin_IllegalArgumentException_sfqr8_k$('Step must be greater than Int.MIN_VALUE to avoid overflow on negation.');
    this.first_1 = start;
    this.last_1 = getProgressionLastElement(start, endInclusive, step);
    this.step_1 = step;
  }
  iterator_jk1svi_k$() {
    return new IntProgressionIterator(this.first_1, this.last_1, this.step_1);
  }
  isEmpty_y1axqb_k$() {
    return this.step_1 > 0 ? this.first_1 > this.last_1 : this.first_1 < this.last_1;
  }
  equals(other) {
    var tmp;
    if (other instanceof IntProgression) {
      tmp = this.isEmpty_y1axqb_k$() && other.isEmpty_y1axqb_k$() || (this.first_1 === other.first_1 && this.last_1 === other.last_1 && this.step_1 === other.step_1);
    } else {
      tmp = false;
    }
    return tmp;
  }
  hashCode() {
    return this.isEmpty_y1axqb_k$() ? -1 : imul_0(31, imul_0(31, this.first_1) + this.last_1 | 0) + this.step_1 | 0;
  }
  toString() {
    return this.step_1 > 0 ? '' + this.first_1 + '..' + this.last_1 + ' step ' + this.step_1 : '' + this.first_1 + ' downTo ' + this.last_1 + ' step ' + (-this.step_1 | 0);
  }
}
class IntRange extends IntProgression {
  constructor(start, endInclusive) {
    Companion_getInstance_9();
    super(start, endInclusive, 1);
  }
  get_start_iypx6h_k$() {
    return this.first_1;
  }
  get_endInclusive_r07xpi_k$() {
    return this.last_1;
  }
  isEmpty_y1axqb_k$() {
    return this.first_1 > this.last_1;
  }
  equals(other) {
    var tmp;
    if (other instanceof IntRange) {
      tmp = this.isEmpty_y1axqb_k$() && other.isEmpty_y1axqb_k$() || (this.first_1 === other.first_1 && this.last_1 === other.last_1);
    } else {
      tmp = false;
    }
    return tmp;
  }
  hashCode() {
    return this.isEmpty_y1axqb_k$() ? -1 : imul_0(31, this.first_1) + this.last_1 | 0;
  }
  toString() {
    return '' + this.first_1 + '..' + this.last_1;
  }
}
class IntProgressionIterator extends IntIterator {
  constructor(first, last, step) {
    super();
    this.step_1 = step;
    this.finalElement_1 = last;
    this.hasNext_1 = this.step_1 > 0 ? first <= last : first >= last;
    this.next_1 = this.hasNext_1 ? first : this.finalElement_1;
  }
  hasNext_bitz1p_k$() {
    return this.hasNext_1;
  }
  nextInt_ujorgc_k$() {
    var value = this.next_1;
    if (value === this.finalElement_1) {
      if (!this.hasNext_1)
        throw NoSuchElementException.new_kotlin_NoSuchElementException_wy3d4q_k$();
      this.hasNext_1 = false;
    } else {
      this.next_1 = this.next_1 + this.step_1 | 0;
    }
    return value;
  }
}
class Companion_10 {
  fromClosedRange_y6bqsv_k$(rangeStart, rangeEnd, step) {
    return new IntProgression(rangeStart, rangeEnd, step);
  }
}
class ClosedFloatingPointRange {}
function contains(value) {
  return this.lessThanOrEquals_r7k2jg_k$(this.get_start_iypx6h_k$(), value) && this.lessThanOrEquals_r7k2jg_k$(value, this.get_endInclusive_r07xpi_k$());
}
function isEmpty() {
  return !this.lessThanOrEquals_r7k2jg_k$(this.get_start_iypx6h_k$(), this.get_endInclusive_r07xpi_k$());
}
class ClosedDoubleRange {
  constructor(start, endInclusive) {
    this._start_1 = start;
    this._endInclusive_1 = endInclusive;
  }
  get_start_iypx6h_k$() {
    return this._start_1;
  }
  get_endInclusive_r07xpi_k$() {
    return this._endInclusive_1;
  }
  lessThanOrEquals_yc5mws_k$(a, b) {
    return a <= b;
  }
  lessThanOrEquals_r7k2jg_k$(a, b) {
    var tmp = typeof a === 'number' ? a : THROW_CCE();
    return this.lessThanOrEquals_yc5mws_k$(tmp, typeof b === 'number' ? b : THROW_CCE());
  }
  contains_p5zavb_k$(value) {
    return value >= this._start_1 && value <= this._endInclusive_1;
  }
  contains_3tkdvy_k$(value) {
    return this.contains_p5zavb_k$(typeof value === 'number' ? value : THROW_CCE());
  }
  isEmpty_y1axqb_k$() {
    return !(this._start_1 <= this._endInclusive_1);
  }
  equals(other) {
    var tmp;
    if (other instanceof ClosedDoubleRange) {
      tmp = this.isEmpty_y1axqb_k$() && other.isEmpty_y1axqb_k$() || (this._start_1 === other._start_1 && this._endInclusive_1 === other._endInclusive_1);
    } else {
      tmp = false;
    }
    return tmp;
  }
  hashCode() {
    return this.isEmpty_y1axqb_k$() ? -1 : imul_0(31, getNumberHashCode(this._start_1)) + getNumberHashCode(this._endInclusive_1) | 0;
  }
  toString() {
    return '' + this._start_1 + '..' + this._endInclusive_1;
  }
}
class Companion_11 {
  constructor() {
    Companion_instance_11 = this;
    this.MIN_1 = new Instant(new Long(342103040, -7347440), 0);
    this.MAX_1 = new Instant(new Long(-90867457, 7347410), 999999999);
  }
  fromEpochSeconds_elt3wg_k$(epochSeconds, nanosecondAdjustment) {
    var other = new Long(1000000000, 0);
    var q = divide(nanosecondAdjustment, other);
    if (compare(bitwiseXor(nanosecondAdjustment, other), new Long(0, 0)) < 0 && !equalsLong(multiply(q, other), nanosecondAdjustment)) {
      var _unary__edvuaz = q;
      q = subtract(_unary__edvuaz, get_ONE());
    }
    var b = q;
    var sum = add(epochSeconds, b);
    if (compare(bitwiseXor(epochSeconds, sum), new Long(0, 0)) < 0 && compare(bitwiseXor(epochSeconds, b), new Long(0, 0)) >= 0) {
      return compare(epochSeconds, new Long(0, 0)) > 0 ? Companion_getInstance_11().MAX_1 : Companion_getInstance_11().MIN_1;
    }
    var seconds = sum;
    var tmp;
    if (compare(seconds, new Long(342103040, -7347440)) < 0) {
      tmp = this.MIN_1;
    } else if (compare(seconds, new Long(-90867457, 7347410)) > 0) {
      tmp = this.MAX_1;
    } else {
      var other_0 = new Long(1000000000, 0);
      var r = modulo(nanosecondAdjustment, other_0);
      var tmp$ret$3 = add(r, bitwiseAnd(other_0, shiftRight(bitwiseAnd(bitwiseXor(r, other_0), bitwiseOr(r, negate(r))), 63)));
      var nanoseconds = convertToInt(tmp$ret$3);
      tmp = new Instant(seconds, nanoseconds);
    }
    return tmp;
  }
  fromEpochSeconds_w2e12k_k$(epochSeconds, nanosecondAdjustment) {
    return this.fromEpochSeconds_elt3wg_k$(epochSeconds, fromInt(nanosecondAdjustment));
  }
  parseOrNull_96pug0_k$(input) {
    return parseIso(input).toInstantOrNull_86bpf4_k$();
  }
}
class Instant {
  constructor(epochSeconds, nanosecondsOfSecond) {
    Companion_getInstance_11();
    this.epochSeconds_1 = epochSeconds;
    this.nanosecondsOfSecond_1 = nanosecondsOfSecond;
    var containsArg = this.epochSeconds_1;
    if (!(compare(new Long(342103040, -7347440), containsArg) <= 0 ? compare(containsArg, new Long(-90867457, 7347410)) <= 0 : false)) {
      var message = 'Instant exceeds minimum or maximum instant';
      throw IllegalArgumentException.new_kotlin_IllegalArgumentException_sfqr8_k$(toString_1(message));
    }
  }
  toEpochMilliseconds_82cfls_k$() {
    if (compare(this.epochSeconds_1, new Long(0, 0)) >= 0) {
      var tmp0 = this.epochSeconds_1;
      var tmp2 = new Long(1000, 0);
      var tmp$ret$0;
      $l$block_1: {
        if (equalsLong(tmp2, new Long(1, 0))) {
          tmp$ret$0 = tmp0;
          break $l$block_1;
        }
        if (equalsLong(tmp0, new Long(1, 0))) {
          tmp$ret$0 = tmp2;
          break $l$block_1;
        }
        if (equalsLong(tmp0, new Long(0, 0)) || equalsLong(tmp2, new Long(0, 0))) {
          tmp$ret$0 = new Long(0, 0);
          break $l$block_1;
        }
        var total = multiply(tmp0, tmp2);
        if (!equalsLong(divide(total, tmp2), tmp0) || (equalsLong(tmp0, new Long(0, -2147483648)) && equalsLong(tmp2, new Long(-1, -1))) || (equalsLong(tmp2, new Long(0, -2147483648)) && equalsLong(tmp0, new Long(-1, -1)))) {
          return new Long(-1, 2147483647);
        }
        tmp$ret$0 = total;
      }
      var millis = tmp$ret$0;
      var b = fromInt(this.nanosecondsOfSecond_1 / 1000000 | 0);
      var sum = add(millis, b);
      if (compare(bitwiseXor(millis, sum), new Long(0, 0)) < 0 && compare(bitwiseXor(millis, b), new Long(0, 0)) >= 0) {
        return new Long(-1, 2147483647);
      }
      return sum;
    } else {
      var this_0 = this.epochSeconds_1;
      var tmp0_0 = add(this_0, fromInt(1));
      var tmp2_0 = new Long(1000, 0);
      var tmp$ret$5;
      $l$block_4: {
        if (equalsLong(tmp2_0, new Long(1, 0))) {
          tmp$ret$5 = tmp0_0;
          break $l$block_4;
        }
        if (equalsLong(tmp0_0, new Long(1, 0))) {
          tmp$ret$5 = tmp2_0;
          break $l$block_4;
        }
        if (equalsLong(tmp0_0, new Long(0, 0)) || equalsLong(tmp2_0, new Long(0, 0))) {
          tmp$ret$5 = new Long(0, 0);
          break $l$block_4;
        }
        var total_0 = multiply(tmp0_0, tmp2_0);
        if (!equalsLong(divide(total_0, tmp2_0), tmp0_0) || (equalsLong(tmp0_0, new Long(0, -2147483648)) && equalsLong(tmp2_0, new Long(-1, -1))) || (equalsLong(tmp2_0, new Long(0, -2147483648)) && equalsLong(tmp0_0, new Long(-1, -1)))) {
          return new Long(0, -2147483648);
        }
        tmp$ret$5 = total_0;
      }
      var millis_0 = tmp$ret$5;
      var b_0 = fromInt((this.nanosecondsOfSecond_1 / 1000000 | 0) - 1000 | 0);
      var sum_0 = add(millis_0, b_0);
      if (compare(bitwiseXor(millis_0, sum_0), new Long(0, 0)) < 0 && compare(bitwiseXor(millis_0, b_0), new Long(0, 0)) >= 0) {
        return new Long(0, -2147483648);
      }
      return sum_0;
    }
  }
  compareTo_stdc3w_k$(other) {
    var s = this.epochSeconds_1.compareTo_222nlo_k$(other.epochSeconds_1);
    if (!(s === 0)) {
      return s;
    }
    return compareTo(this.nanosecondsOfSecond_1, other.nanosecondsOfSecond_1);
  }
  compareTo_hpufkf_k$(other) {
    return this.compareTo_stdc3w_k$(other instanceof Instant ? other : THROW_CCE());
  }
  equals(other) {
    var tmp;
    if (this === other) {
      tmp = true;
    } else {
      var tmp_0;
      var tmp_1;
      if (other instanceof Instant) {
        tmp_1 = equalsLong(this.epochSeconds_1, other.epochSeconds_1);
      } else {
        tmp_1 = false;
      }
      if (tmp_1) {
        tmp_0 = this.nanosecondsOfSecond_1 === other.nanosecondsOfSecond_1;
      } else {
        tmp_0 = false;
      }
      tmp = tmp_0;
    }
    return tmp;
  }
  hashCode() {
    return this.epochSeconds_1.hashCode() + imul_0(51, this.nanosecondsOfSecond_1) | 0;
  }
  toString() {
    return formatIso(this);
  }
}
class Success {
  constructor(epochSeconds, nanosecondsOfSecond) {
    this.epochSeconds_1 = epochSeconds;
    this.nanosecondsOfSecond_1 = nanosecondsOfSecond;
  }
  toInstantOrNull_86bpf4_k$() {
    var tmp;
    if (compare(this.epochSeconds_1, Companion_getInstance_11().MIN_1.epochSeconds_1) < 0 || compare(this.epochSeconds_1, Companion_getInstance_11().MAX_1.epochSeconds_1) > 0) {
      tmp = null;
    } else {
      tmp = Companion_getInstance_11().fromEpochSeconds_w2e12k_k$(this.epochSeconds_1, this.nanosecondsOfSecond_1);
    }
    return tmp;
  }
}
class Failure {
  constructor(error, input) {
    this.error_1 = error;
    this.input_1 = input;
  }
  toInstantOrNull_86bpf4_k$() {
    return null;
  }
}
class Companion_12 {
  fromInstant_a5f29v_k$(instant) {
    var localSecond = instant.epochSeconds_1;
    var other = new Long(86400, 0);
    var q = divide(localSecond, other);
    if (compare(bitwiseXor(localSecond, other), new Long(0, 0)) < 0 && !equalsLong(multiply(q, other), localSecond)) {
      var _unary__edvuaz = q;
      q = subtract(_unary__edvuaz, get_ONE());
    }
    var epochDays = q;
    var other_0 = new Long(86400, 0);
    var r = modulo(localSecond, other_0);
    var tmp$ret$1 = add(r, bitwiseAnd(other_0, shiftRight(bitwiseAnd(bitwiseXor(r, other_0), bitwiseOr(r, negate(r))), 63)));
    var secsOfDay = convertToInt(tmp$ret$1);
    var year;
    var month;
    var day;
    var zeroDay = add(epochDays, fromInt(719528));
    var this_0 = zeroDay;
    zeroDay = subtract(this_0, fromInt(60));
    var adjust = new Long(0, 0);
    if (compare(zeroDay, new Long(0, 0)) < 0) {
      var this_1 = zeroDay;
      var this_2 = add(this_1, fromInt(1));
      var this_3 = divide(this_2, fromInt(146097));
      var adjustCycles = subtract(this_3, fromInt(1));
      adjust = multiply(adjustCycles, fromInt(400));
      var tmp = zeroDay;
      var this_4 = negate(adjustCycles);
      var tmp$ret$10 = multiply(this_4, fromInt(146097));
      zeroDay = add(tmp, tmp$ret$10);
    }
    var this_5 = multiply(numberToLong(400), zeroDay);
    var this_6 = add(this_5, fromInt(591));
    var yearEst = divide(this_6, fromInt(146097));
    var tmp_0 = zeroDay;
    var tmp_1 = multiply(numberToLong(365), yearEst);
    var this_7 = yearEst;
    var tmp$ret$13 = divide(this_7, fromInt(4));
    var tmp_2 = add(tmp_1, tmp$ret$13);
    var this_8 = yearEst;
    var tmp$ret$14 = divide(this_8, fromInt(100));
    var tmp_3 = subtract(tmp_2, tmp$ret$14);
    var this_9 = yearEst;
    var tmp$ret$15 = divide(this_9, fromInt(400));
    var doyEst = subtract(tmp_0, add(tmp_3, tmp$ret$15));
    if (compare(doyEst, new Long(0, 0)) < 0) {
      var _unary__edvuaz_0 = yearEst;
      yearEst = subtract(_unary__edvuaz_0, get_ONE());
      var tmp_4 = zeroDay;
      var tmp_5 = multiply(numberToLong(365), yearEst);
      var this_10 = yearEst;
      var tmp$ret$16 = divide(this_10, fromInt(4));
      var tmp_6 = add(tmp_5, tmp$ret$16);
      var this_11 = yearEst;
      var tmp$ret$17 = divide(this_11, fromInt(100));
      var tmp_7 = subtract(tmp_6, tmp$ret$17);
      var this_12 = yearEst;
      var tmp$ret$18 = divide(this_12, fromInt(400));
      doyEst = subtract(tmp_4, add(tmp_7, tmp$ret$18));
    }
    yearEst = add(yearEst, adjust);
    var marchDoy0 = convertToInt(doyEst);
    var marchMonth0 = (imul_0(marchDoy0, 5) + 2 | 0) / 153 | 0;
    month = ((marchMonth0 + 2 | 0) % 12 | 0) + 1 | 0;
    day = (marchDoy0 - ((imul_0(marchMonth0, 306) + 5 | 0) / 10 | 0) | 0) + 1 | 0;
    var tmp0 = yearEst;
    var other_1 = marchMonth0 / 10 | 0;
    var tmp$ret$19 = add(tmp0, fromInt(other_1));
    year = convertToInt(tmp$ret$19);
    var hours = secsOfDay / 3600 | 0;
    var secondWithoutHours = secsOfDay - imul_0(hours, 3600) | 0;
    var minutes = secondWithoutHours / 60 | 0;
    var second = secondWithoutHours - imul_0(minutes, 60) | 0;
    return new UnboundLocalDateTime(year, month, day, hours, minutes, second, instant.nanosecondsOfSecond_1);
  }
}
class UnboundLocalDateTime {
  constructor(year, month, day, hour, minute, second, nanosecond) {
    this.year_1 = year;
    this.month_1 = month;
    this.day_1 = day;
    this.hour_1 = hour;
    this.minute_1 = minute;
    this.second_1 = second;
    this.nanosecond_1 = nanosecond;
  }
  toString() {
    return 'UnboundLocalDateTime(' + this.year_1 + '-' + this.month_1 + '-' + this.day_1 + ' ' + this.hour_1 + ':' + this.minute_1 + ':' + this.second_1 + '.' + this.nanosecond_1 + ')';
  }
}
class LazyThreadSafetyMode extends Enum {}
class UnsafeLazyImpl {
  constructor(initializer) {
    this.initializer_1 = initializer;
    this._value_1 = UNINITIALIZED_VALUE_instance;
  }
  get_value_j01efc_k$() {
    if (this._value_1 === UNINITIALIZED_VALUE_instance) {
      this._value_1 = ensureNotNull(this.initializer_1)();
      this.initializer_1 = null;
    }
    return this._value_1;
  }
  isInitialized_2wsk3a_k$() {
    return !(this._value_1 === UNINITIALIZED_VALUE_instance);
  }
  toString() {
    return this.isInitialized_2wsk3a_k$() ? toString_0(this.get_value_j01efc_k$()) : 'Lazy value not initialized yet.';
  }
}
class UNINITIALIZED_VALUE {}
class Pair {
  constructor(first, second) {
    this.first_1 = first;
    this.second_1 = second;
  }
  toString() {
    return '(' + toString_0(this.first_1) + ', ' + toString_0(this.second_1) + ')';
  }
  component1_7eebsc_k$() {
    return this.first_1;
  }
  component2_7eebsb_k$() {
    return this.second_1;
  }
  hashCode() {
    var result = this.first_1 == null ? 0 : hashCode_0(this.first_1);
    result = imul_0(result, 31) + (this.second_1 == null ? 0 : hashCode_0(this.second_1)) | 0;
    return result;
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof Pair))
      return false;
    if (!equals(this.first_1, other.first_1))
      return false;
    if (!equals(this.second_1, other.second_1))
      return false;
    return true;
  }
}
class Triple {
  constructor(first, second, third) {
    this.first_1 = first;
    this.second_1 = second;
    this.third_1 = third;
  }
  toString() {
    return '(' + toString_0(this.first_1) + ', ' + toString_0(this.second_1) + ', ' + toString_0(this.third_1) + ')';
  }
  component1_7eebsc_k$() {
    return this.first_1;
  }
  component2_7eebsb_k$() {
    return this.second_1;
  }
  component3_7eebsa_k$() {
    return this.third_1;
  }
  hashCode() {
    var result = this.first_1 == null ? 0 : hashCode_0(this.first_1);
    result = imul_0(result, 31) + (this.second_1 == null ? 0 : hashCode_0(this.second_1)) | 0;
    result = imul_0(result, 31) + (this.third_1 == null ? 0 : hashCode_0(this.third_1)) | 0;
    return result;
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof Triple))
      return false;
    if (!equals(this.first_1, other.first_1))
      return false;
    if (!equals(this.second_1, other.second_1))
      return false;
    if (!equals(this.third_1, other.third_1))
      return false;
    return true;
  }
}
class Companion_13 {
  constructor() {
    Companion_instance_13 = this;
    this.MIN_VALUE_1 = _UInt___init__impl__l7qpdl(0);
    this.MAX_VALUE_1 = _UInt___init__impl__l7qpdl(-1);
    this.SIZE_BYTES_1 = 4;
    this.SIZE_BITS_1 = 32;
  }
}
class UInt {
  constructor(data) {
    Companion_getInstance_13();
    this.data_1 = data;
  }
  compareTo_ibw55_k$(other) {
    return UInt__compareTo_impl_yacclj(this.data_1, other);
  }
  compareTo_hpufkf_k$(other) {
    return UInt__compareTo_impl_yacclj_0(this, other);
  }
  toString() {
    return UInt__toString_impl_dbgl21(this.data_1);
  }
  hashCode() {
    return UInt__hashCode_impl_z2mhuw(this.data_1);
  }
  equals(other) {
    return UInt__equals_impl_ffdoxg(this.data_1, other);
  }
}
class SerialDescriptor {}
function get_isInline() {
  return false;
}
class elementDescriptors$1 {
  constructor($this_elementDescriptors) {
    this.$this_elementDescriptors_1 = $this_elementDescriptors;
    this.elementsLeft_1 = $this_elementDescriptors.get_elementsCount_288r0x_k$();
  }
  hasNext_bitz1p_k$() {
    return this.elementsLeft_1 > 0;
  }
  next_20eer_k$() {
    var tmp = this.$this_elementDescriptors_1.get_elementsCount_288r0x_k$();
    var _unary__edvuaz = this.elementsLeft_1;
    this.elementsLeft_1 = _unary__edvuaz - 1 | 0;
    return this.$this_elementDescriptors_1.getElementDescriptor_ncda77_k$(tmp - _unary__edvuaz | 0);
  }
}
class elementDescriptors$$inlined$Iterable$1 {
  constructor($this_elementDescriptors) {
    this.$this_elementDescriptors_1 = $this_elementDescriptors;
  }
  iterator_jk1svi_k$() {
    return new elementDescriptors$1(this.$this_elementDescriptors_1);
  }
}
class SerialKind {
  toString() {
    return ensureNotNull(getKClassFromExpression(this).get_simpleName_r6f8py_k$());
  }
  hashCode() {
    return getStringHashCode(this.toString());
  }
}
class StructureKind extends SerialKind {}
class CLASS extends StructureKind {
  constructor() {
    CLASS_instance = null;
    super();
    CLASS_instance = this;
  }
}
class PrimitiveKind extends SerialKind {}
class STRING extends PrimitiveKind {
  constructor() {
    STRING_instance = null;
    super();
    STRING_instance = this;
  }
}
class PluginGeneratedSerialDescriptor {
  constructor(serialName, generatedSerializer, elementsCount) {
    generatedSerializer = generatedSerializer === VOID ? null : generatedSerializer;
    this.serialName_1 = serialName;
    this.generatedSerializer_1 = generatedSerializer;
    this.elementsCount_1 = elementsCount;
    this.added_1 = -1;
    var tmp = this;
    var tmp_0 = 0;
    var tmp_1 = this.elementsCount_1;
    var tmp_2 = Array(tmp_1);
    while (tmp_0 < tmp_1) {
      tmp_2[tmp_0] = '[UNINITIALIZED]';
      tmp_0 = tmp_0 + 1 | 0;
    }
    tmp.names_1 = tmp_2;
    var tmp_3 = this;
    var size = this.elementsCount_1;
    tmp_3.propertiesAnnotations_1 = Array(size);
    this.classAnnotations_1 = null;
    this.elementsOptionality_1 = booleanArray(this.elementsCount_1);
    this.indices_1 = emptyMap();
    var tmp_4 = this;
    var tmp_5 = LazyThreadSafetyMode_PUBLICATION_getInstance();
    tmp_4.childSerializers$delegate_1 = lazy(tmp_5, PluginGeneratedSerialDescriptor$childSerializers$delegate$lambda(this));
    var tmp_6 = this;
    var tmp_7 = LazyThreadSafetyMode_PUBLICATION_getInstance();
    tmp_6.typeParameterDescriptors$delegate_1 = lazy(tmp_7, PluginGeneratedSerialDescriptor$typeParameterDescriptors$delegate$lambda(this));
    var tmp_8 = this;
    var tmp_9 = LazyThreadSafetyMode_PUBLICATION_getInstance();
    tmp_8._hashCode$delegate_1 = lazy(tmp_9, PluginGeneratedSerialDescriptor$_hashCode$delegate$lambda(this));
  }
  get_serialName_u2rqhk_k$() {
    return this.serialName_1;
  }
  get_elementsCount_288r0x_k$() {
    return this.elementsCount_1;
  }
  get_kind_wop7ml_k$() {
    return CLASS_getInstance();
  }
  get_typeParameterDescriptors_3o94ow_k$() {
    var tmp0 = this.typeParameterDescriptors$delegate_1;
    var tmp = KProperty1;
    return tmp0.get_value_j01efc_k$();
  }
  getElementDescriptor_ncda77_k$(index) {
    return getChecked(_get_childSerializers__7vnyfa(this), index).get_descriptor_wjt6a0_k$();
  }
  getElementName_u4sqmf_k$(index) {
    return getChecked(this.names_1, index);
  }
  equals(other) {
    var tmp$ret$0;
    $l$block_5: {
      if (this === other) {
        tmp$ret$0 = true;
        break $l$block_5;
      }
      if (!(other instanceof PluginGeneratedSerialDescriptor)) {
        tmp$ret$0 = false;
        break $l$block_5;
      }
      if (!(this.get_serialName_u2rqhk_k$() === other.get_serialName_u2rqhk_k$())) {
        tmp$ret$0 = false;
        break $l$block_5;
      }
      if (!contentEquals(this.get_typeParameterDescriptors_3o94ow_k$(), other.get_typeParameterDescriptors_3o94ow_k$())) {
        tmp$ret$0 = false;
        break $l$block_5;
      }
      if (!(this.get_elementsCount_288r0x_k$() === other.get_elementsCount_288r0x_k$())) {
        tmp$ret$0 = false;
        break $l$block_5;
      }
      var inductionVariable = 0;
      var last = this.get_elementsCount_288r0x_k$();
      if (inductionVariable < last)
        do {
          var index = inductionVariable;
          inductionVariable = inductionVariable + 1 | 0;
          if (!(this.getElementDescriptor_ncda77_k$(index).get_serialName_u2rqhk_k$() === other.getElementDescriptor_ncda77_k$(index).get_serialName_u2rqhk_k$())) {
            tmp$ret$0 = false;
            break $l$block_5;
          }
          if (!equals(this.getElementDescriptor_ncda77_k$(index).get_kind_wop7ml_k$(), other.getElementDescriptor_ncda77_k$(index).get_kind_wop7ml_k$())) {
            tmp$ret$0 = false;
            break $l$block_5;
          }
        }
         while (inductionVariable < last);
      tmp$ret$0 = true;
    }
    return tmp$ret$0;
  }
  hashCode() {
    return _get__hashCode__tgwhef(this);
  }
  toString() {
    return toStringImpl_0(this);
  }
}
class InlineClassDescriptor extends PluginGeneratedSerialDescriptor {
  constructor(name, generatedSerializer) {
    super(name, generatedSerializer, 1);
    this.isInline_1 = true;
  }
  get_isInline_usk17w_k$() {
    return this.isInline_1;
  }
  hashCode() {
    return imul_0(super.hashCode(), 31);
  }
  equals(other) {
    var tmp$ret$0;
    $l$block_5: {
      if (this === other) {
        tmp$ret$0 = true;
        break $l$block_5;
      }
      if (!(other instanceof InlineClassDescriptor)) {
        tmp$ret$0 = false;
        break $l$block_5;
      }
      if (!(this.get_serialName_u2rqhk_k$() === other.get_serialName_u2rqhk_k$())) {
        tmp$ret$0 = false;
        break $l$block_5;
      }
      if (!(other.isInline_1 && contentEquals(this.get_typeParameterDescriptors_3o94ow_k$(), other.get_typeParameterDescriptors_3o94ow_k$()))) {
        tmp$ret$0 = false;
        break $l$block_5;
      }
      if (!(this.get_elementsCount_288r0x_k$() === other.get_elementsCount_288r0x_k$())) {
        tmp$ret$0 = false;
        break $l$block_5;
      }
      var inductionVariable = 0;
      var last = this.get_elementsCount_288r0x_k$();
      if (inductionVariable < last)
        do {
          var index = inductionVariable;
          inductionVariable = inductionVariable + 1 | 0;
          if (!(this.getElementDescriptor_ncda77_k$(index).get_serialName_u2rqhk_k$() === other.getElementDescriptor_ncda77_k$(index).get_serialName_u2rqhk_k$())) {
            tmp$ret$0 = false;
            break $l$block_5;
          }
          if (!equals(this.getElementDescriptor_ncda77_k$(index).get_kind_wop7ml_k$(), other.getElementDescriptor_ncda77_k$(index).get_kind_wop7ml_k$())) {
            tmp$ret$0 = false;
            break $l$block_5;
          }
        }
         while (inductionVariable < last);
      tmp$ret$0 = true;
    }
    return tmp$ret$0;
  }
}
class GeneratedSerializer {}
function typeParametersSerializers() {
  return get_EMPTY_SERIALIZER_ARRAY();
}
class InlinePrimitiveDescriptor$1 {
  constructor($primitiveSerializer) {
    this.$primitiveSerializer_1 = $primitiveSerializer;
  }
  childSerializers_5ghqw5_k$() {
    return [this.$primitiveSerializer_1];
  }
  get_descriptor_wjt6a0_k$() {
    var message = 'unsupported';
    throw IllegalStateException.new_kotlin_IllegalStateException_w47ei6_k$(toString_1(message));
  }
}
class StringSerializer {
  constructor() {
    StringSerializer_instance = this;
    this.descriptor_1 = new PrimitiveSerialDescriptor('kotlin.String', STRING_getInstance());
  }
  get_descriptor_wjt6a0_k$() {
    return this.descriptor_1;
  }
}
class PrimitiveSerialDescriptor {
  constructor(serialName, kind) {
    this.serialName_1 = serialName;
    this.kind_1 = kind;
  }
  get_serialName_u2rqhk_k$() {
    return this.serialName_1;
  }
  get_kind_wop7ml_k$() {
    return this.kind_1;
  }
  get_elementsCount_288r0x_k$() {
    return 0;
  }
  getElementName_u4sqmf_k$(index) {
    error(this);
  }
  getElementDescriptor_ncda77_k$(index) {
    error(this);
  }
  toString() {
    return 'PrimitiveDescriptor(' + this.serialName_1 + ')';
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof PrimitiveSerialDescriptor))
      return false;
    if (this.serialName_1 === other.serialName_1 && equals(this.kind_1, other.kind_1))
      return true;
    return false;
  }
  hashCode() {
    return getStringHashCode(this.serialName_1) + imul_0(31, this.kind_1.hashCode()) | 0;
  }
}
class SerializableWith {}
class Companion_14 {}
class JsonElement {}
class JsonPrimitive extends JsonElement {
  toString() {
    return this.get_content_h02jrk_k$();
  }
}
class JsonNull extends JsonPrimitive {
  constructor() {
    JsonNull_instance = null;
    super();
    JsonNull_instance = this;
    this.content_1 = 'null';
  }
  get_isString_zep7bw_k$() {
    return false;
  }
  get_content_h02jrk_k$() {
    return this.content_1;
  }
}
class Companion_15 {}
class Companion_16 {}
class JsonArray extends JsonElement {
  constructor(content) {
    super();
    this.content_1 = content;
  }
  equals(other) {
    return equals(this.content_1, other);
  }
  hashCode() {
    return hashCode_0(this.content_1);
  }
  toString() {
    return joinToString_0(this.content_1, ',', '[', ']');
  }
  isEmpty_y1axqb_k$() {
    return this.content_1.isEmpty_y1axqb_k$();
  }
  contains_ba8w01_k$(element) {
    return this.content_1.contains_aljjnj_k$(element);
  }
  contains_aljjnj_k$(element) {
    if (!(element instanceof JsonElement))
      return false;
    return this.contains_ba8w01_k$(element instanceof JsonElement ? element : THROW_CCE());
  }
  iterator_jk1svi_k$() {
    return this.content_1.iterator_jk1svi_k$();
  }
  get_c1px32_k$(index) {
    return this.content_1.get_c1px32_k$(index);
  }
  indexOf_tu0qjb_k$(element) {
    return this.content_1.indexOf_si1fv9_k$(element);
  }
  indexOf_si1fv9_k$(element) {
    if (!(element instanceof JsonElement))
      return -1;
    return this.indexOf_tu0qjb_k$(element instanceof JsonElement ? element : THROW_CCE());
  }
  listIterator_70e65o_k$(index) {
    return this.content_1.listIterator_70e65o_k$(index);
  }
  get_size_woubt6_k$() {
    return this.content_1.get_size_woubt6_k$();
  }
}
class Companion_17 {}
class JsonObject extends JsonElement {
  constructor(content) {
    super();
    this.content_1 = content;
  }
  equals(other) {
    return equals(this.content_1, other);
  }
  hashCode() {
    return hashCode_0(this.content_1);
  }
  toString() {
    var tmp = this.content_1.get_entries_p20ztl_k$();
    return joinToString_0(tmp, ',', '{', '}', VOID, VOID, JsonObject$toString$lambda);
  }
  isEmpty_y1axqb_k$() {
    return this.content_1.isEmpty_y1axqb_k$();
  }
  containsKey_w445h6_k$(key) {
    return this.content_1.containsKey_aw81wo_k$(key);
  }
  containsKey_aw81wo_k$(key) {
    if (!(!(key == null) ? typeof key === 'string' : false))
      return false;
    return this.containsKey_w445h6_k$((!(key == null) ? typeof key === 'string' : false) ? key : THROW_CCE());
  }
  get_6bo4tg_k$(key) {
    return this.content_1.get_wei43m_k$(key);
  }
  get_wei43m_k$(key) {
    if (!(!(key == null) ? typeof key === 'string' : false))
      return null;
    return this.get_6bo4tg_k$((!(key == null) ? typeof key === 'string' : false) ? key : THROW_CCE());
  }
  get_size_woubt6_k$() {
    return this.content_1.get_size_woubt6_k$();
  }
  get_keys_wop4xp_k$() {
    return this.content_1.get_keys_wop4xp_k$();
  }
  get_values_ksazhn_k$() {
    return this.content_1.get_values_ksazhn_k$();
  }
  get_entries_p20ztl_k$() {
    return this.content_1.get_entries_p20ztl_k$();
  }
}
class JsonLiteral extends JsonPrimitive {
  constructor(body, isString, coerceToInlineType) {
    coerceToInlineType = coerceToInlineType === VOID ? null : coerceToInlineType;
    super();
    this.isString_1 = isString;
    this.coerceToInlineType_1 = coerceToInlineType;
    this.content_1 = toString_1(body);
    if (!(this.coerceToInlineType_1 == null)) {
      if (!this.coerceToInlineType_1.get_isInline_usk17w_k$()) {
        var message = 'Failed requirement.';
        throw IllegalArgumentException.new_kotlin_IllegalArgumentException_sfqr8_k$(toString_1(message));
      }
    }
  }
  get_isString_zep7bw_k$() {
    return this.isString_1;
  }
  get_content_h02jrk_k$() {
    return this.content_1;
  }
  toString() {
    var tmp;
    if (this.isString_1) {
      var this_0 = StringBuilder.new_kotlin_text_StringBuilder_u46mrb_k$();
      printQuoted(this_0, this.content_1);
      tmp = this_0.toString();
    } else {
      tmp = this.content_1;
    }
    return tmp;
  }
  equals(other) {
    if (this === other)
      return true;
    if (other == null || !getKClassFromExpression(this).equals(getKClassFromExpression(other)))
      return false;
    if (!(other instanceof JsonLiteral))
      THROW_CCE();
    if (!(this.isString_1 === other.isString_1))
      return false;
    if (!(this.content_1 === other.content_1))
      return false;
    return true;
  }
  hashCode() {
    var result = getBooleanHashCode(this.isString_1);
    result = imul_0(31, result) + getStringHashCode(this.content_1) | 0;
    return result;
  }
}
class Run {
  constructor(run) {
    this.run_1 = run;
  }
  toString() {
    return 'Run(run=' + toString_1(this.run_1) + ')';
  }
  hashCode() {
    return hashCode_0(this.run_1);
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof Run))
      return false;
    if (!equals(this.run_1, other.run_1))
      return false;
    return true;
  }
}
class Action {
  constructor(name, args) {
    this.name_1 = name;
    this.args_1 = args;
  }
  toString() {
    return 'Action(name=' + this.name_1 + ', args=' + this.args_1 + ')';
  }
  hashCode() {
    var result = getStringHashCode(this.name_1);
    result = imul_0(result, 31) + (this.args_1 == null ? 0 : getStringHashCode(this.args_1)) | 0;
    return result;
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof Action))
      return false;
    if (!(this.name_1 === other.name_1))
      return false;
    if (!(this.args_1 == other.args_1))
      return false;
    return true;
  }
}
class Words {
  constructor(phone) {
    this.phone_1 = phone;
    this.unavailable_1 = 'unavailable';
    this.unnamedControl_1 = '';
    this.hiddenImage_1 = '';
  }
  get_unavailable_2w02jr_k$() {
    return this.unavailable_1;
  }
  get_unnamedControl_sacovu_k$() {
    return this.unnamedControl_1;
  }
  get_hiddenImage_eeqvs_k$() {
    return this.hiddenImage_1;
  }
  more_d8r7tv_k$(count) {
    return '';
  }
  dotsFilled_vi0i44_k$(filled, count) {
    return '\u25CF ' + filled + '/' + count;
  }
  dotsFaded_yd6ssi_k$(faded, count) {
    return '\u25D0 ' + faded + '/' + count;
  }
  dotsInColors_m9h0vb_k$(filled, count, colors) {
    return repeat('\u25CF', colors) + (' ' + filled + '/' + count);
  }
  clock_tnw9s1_k$(pattern, timeZone, epochMillis) {
    return this.phone_1.clock(pattern, timeZone, toNumber(epochMillis));
  }
  number_no5e03_k$(value) {
    return this.phone_1.number(value);
  }
  percent_l9j23l_k$(fraction) {
    return this.phone_1.number(fraction * 100) + '%';
  }
}
class Watch {
  constructor() {
    this.pathOf_1 = new Map();
    this.nodes_1 = LinkedHashMap.new_kotlin_collections_LinkedHashMap_ga0any_k$();
    this.squeezed_1 = LinkedHashMap.new_kotlin_collections_LinkedHashMap_ga0any_k$();
  }
  around_1j1ffr_k$(view, path, isWhole) {
    return view.wrapped_5ifyjw_k$(Watch$around$lambda(isWhole, this, path));
  }
}
class TextMeasurer {}
class sam$com_anthropic_claude_madewidget_bitmaprenderer_layout_TextMeasurer$0 {
  constructor(function_0) {
    this.function_1 = function_0;
  }
  shape_3cp7zk_k$(text, font) {
    return this.function_1(text, font);
  }
  getFunctionDelegate_jtodtf_k$() {
    return this.function_1;
  }
  equals(other) {
    var tmp;
    if (!(other == null) ? isInterface(other, TextMeasurer) : false) {
      var tmp_0;
      if (!(other == null) ? isInterface(other, FunctionAdapter) : false) {
        tmp_0 = equals(this.getFunctionDelegate_jtodtf_k$(), other.getFunctionDelegate_jtodtf_k$());
      } else {
        tmp_0 = false;
      }
      tmp = tmp_0;
    } else {
      tmp = false;
    }
    return tmp;
  }
  hashCode() {
    return hashCode_0(this.getFunctionDelegate_jtodtf_k$());
  }
}
class Box {
  constructor(left, top, right, bottom) {
    this.left_1 = left;
    this.top_1 = top;
    this.right_1 = right;
    this.bottom_1 = bottom;
  }
  copy_egrqb9_k$(left, top, right, bottom) {
    return new Box(left, top, right, bottom);
  }
  copy$default_6ytg3d_k$(left, top, right, bottom, $super) {
    left = left === VOID ? this.left_1 : left;
    top = top === VOID ? this.top_1 : top;
    right = right === VOID ? this.right_1 : right;
    bottom = bottom === VOID ? this.bottom_1 : bottom;
    return $super === VOID ? this.copy_egrqb9_k$(left, top, right, bottom) : $super.copy_egrqb9_k$.call(this, left, top, right, bottom);
  }
  toString() {
    return 'Box(left=' + this.left_1 + ', top=' + this.top_1 + ', right=' + this.right_1 + ', bottom=' + this.bottom_1 + ')';
  }
  hashCode() {
    var result = getNumberHashCode(this.left_1);
    result = imul_0(result, 31) + getNumberHashCode(this.top_1) | 0;
    result = imul_0(result, 31) + getNumberHashCode(this.right_1) | 0;
    result = imul_0(result, 31) + getNumberHashCode(this.bottom_1) | 0;
    return result;
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof Box))
      return false;
    if (!equals(this.left_1, other.left_1))
      return false;
    if (!equals(this.top_1, other.top_1))
      return false;
    if (!equals(this.right_1, other.right_1))
      return false;
    if (!equals(this.bottom_1, other.bottom_1))
      return false;
    return true;
  }
}
class Act {
  constructor(action, isSlow) {
    this.action_1 = action;
    this.isSlow_1 = isSlow;
  }
  toString() {
    return 'Act(action=' + toString_1(this.action_1) + ', isSlow=' + this.isSlow_1 + ')';
  }
  hashCode() {
    var result = hashCode_0(this.action_1);
    result = imul_0(result, 31) + getBooleanHashCode(this.isSlow_1) | 0;
    return result;
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof Act))
      return false;
    if (!equals(this.action_1, other.action_1))
      return false;
    if (!(this.isSlow_1 === other.isSlow_1))
      return false;
    return true;
  }
}
class Link {
  constructor(url) {
    this.url_1 = url;
  }
  toString() {
    return 'Link';
  }
  hashCode() {
    return getStringHashCode(this.url_1);
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof Link))
      return false;
    if (!(this.url_1 === other.url_1))
      return false;
    return true;
  }
}
class Notice {
  toString() {
    return 'Notice';
  }
  hashCode() {
    return -80444486;
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof Notice))
      return false;
    return true;
  }
}
class Page {
  toString() {
    return 'Page';
  }
  hashCode() {
    return -1743052815;
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof Page))
      return false;
    return true;
  }
}
class Unavailable {
  toString() {
    return 'Unavailable';
  }
  hashCode() {
    return -1274828626;
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof Unavailable))
      return false;
    return true;
  }
}
class TapRole extends Enum {}
class TapArea {
  constructor(box, cornerRadius, label, target, path, isChecked, role, uncut) {
    isChecked = isChecked === VOID ? null : isChecked;
    role = role === VOID ? TapRole_Button_getInstance() : role;
    uncut = uncut === VOID ? null : uncut;
    this.box_1 = box;
    this.cornerRadius_1 = cornerRadius;
    this.label_1 = label;
    this.target_1 = target;
    this.path_1 = path;
    this.isChecked_1 = isChecked;
    this.role_1 = role;
    this.uncut_1 = uncut;
  }
  toString() {
    return 'TapArea';
  }
  copy_i6dbds_k$(box, cornerRadius, label, target, path, isChecked, role, uncut) {
    return new TapArea(box, cornerRadius, label, target, path, isChecked, role, uncut);
  }
  copy$default_3jvov5_k$(box, cornerRadius, label, target, path, isChecked, role, uncut, $super) {
    box = box === VOID ? this.box_1 : box;
    cornerRadius = cornerRadius === VOID ? this.cornerRadius_1 : cornerRadius;
    label = label === VOID ? this.label_1 : label;
    target = target === VOID ? this.target_1 : target;
    path = path === VOID ? this.path_1 : path;
    isChecked = isChecked === VOID ? this.isChecked_1 : isChecked;
    role = role === VOID ? this.role_1 : role;
    uncut = uncut === VOID ? this.uncut_1 : uncut;
    return $super === VOID ? this.copy_i6dbds_k$(box, cornerRadius, label, target, path, isChecked, role, uncut) : $super.copy_i6dbds_k$.call(this, box, cornerRadius, label, target, path, isChecked, role, uncut);
  }
  hashCode() {
    var result = this.box_1.hashCode();
    result = imul_0(result, 31) + getNumberHashCode(this.cornerRadius_1) | 0;
    result = imul_0(result, 31) + getStringHashCode(this.label_1) | 0;
    result = imul_0(result, 31) + hashCode_0(this.target_1) | 0;
    result = imul_0(result, 31) + hashCode_0(this.path_1) | 0;
    result = imul_0(result, 31) + (this.isChecked_1 == null ? 0 : getBooleanHashCode(this.isChecked_1)) | 0;
    result = imul_0(result, 31) + this.role_1.hashCode() | 0;
    result = imul_0(result, 31) + (this.uncut_1 == null ? 0 : getStringHashCode(this.uncut_1)) | 0;
    return result;
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof TapArea))
      return false;
    if (!this.box_1.equals(other.box_1))
      return false;
    if (!equals(this.cornerRadius_1, other.cornerRadius_1))
      return false;
    if (!(this.label_1 === other.label_1))
      return false;
    if (!equals(this.target_1, other.target_1))
      return false;
    if (!equals(this.path_1, other.path_1))
      return false;
    if (!(this.isChecked_1 == other.isChecked_1))
      return false;
    if (!this.role_1.equals(other.role_1))
      return false;
    if (!(this.uncut_1 == other.uncut_1))
      return false;
    return true;
  }
}
class Face extends Enum {}
class Align extends Enum {}
class LiveTimer {
  constructor(box, baseEpochMillis, countsDown, textSize, weight, face, align, lightColor, darkColor, pattern, timeZone) {
    pattern = pattern === VOID ? null : pattern;
    timeZone = timeZone === VOID ? null : timeZone;
    this.box_1 = box;
    this.baseEpochMillis_1 = baseEpochMillis;
    this.countsDown_1 = countsDown;
    this.textSize_1 = textSize;
    this.weight_1 = weight;
    this.face_1 = face;
    this.align_1 = align;
    this.lightColor_1 = lightColor;
    this.darkColor_1 = darkColor;
    this.pattern_1 = pattern;
    this.timeZone_1 = timeZone;
  }
  toString() {
    return 'LiveTimer(box=' + this.box_1.toString() + ', baseEpochMillis=' + this.baseEpochMillis_1.toString() + ', countsDown=' + this.countsDown_1 + ', textSize=' + this.textSize_1 + ', weight=' + this.weight_1 + ', face=' + this.face_1.toString() + ', align=' + this.align_1.toString() + ', lightColor=' + this.lightColor_1 + ', darkColor=' + this.darkColor_1 + ', pattern=' + this.pattern_1 + ', timeZone=' + this.timeZone_1 + ')';
  }
  hashCode() {
    var result = this.box_1.hashCode();
    result = imul_0(result, 31) + this.baseEpochMillis_1.hashCode() | 0;
    result = imul_0(result, 31) + getBooleanHashCode(this.countsDown_1) | 0;
    result = imul_0(result, 31) + getNumberHashCode(this.textSize_1) | 0;
    result = imul_0(result, 31) + this.weight_1 | 0;
    result = imul_0(result, 31) + this.face_1.hashCode() | 0;
    result = imul_0(result, 31) + this.align_1.hashCode() | 0;
    result = imul_0(result, 31) + this.lightColor_1 | 0;
    result = imul_0(result, 31) + this.darkColor_1 | 0;
    result = imul_0(result, 31) + (this.pattern_1 == null ? 0 : getStringHashCode(this.pattern_1)) | 0;
    result = imul_0(result, 31) + (this.timeZone_1 == null ? 0 : getStringHashCode(this.timeZone_1)) | 0;
    return result;
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof LiveTimer))
      return false;
    if (!this.box_1.equals(other.box_1))
      return false;
    if (!equalsLong(this.baseEpochMillis_1, other.baseEpochMillis_1))
      return false;
    if (!(this.countsDown_1 === other.countsDown_1))
      return false;
    if (!equals(this.textSize_1, other.textSize_1))
      return false;
    if (!(this.weight_1 === other.weight_1))
      return false;
    if (!this.face_1.equals(other.face_1))
      return false;
    if (!this.align_1.equals(other.align_1))
      return false;
    if (!(this.lightColor_1 === other.lightColor_1))
      return false;
    if (!(this.darkColor_1 === other.darkColor_1))
      return false;
    if (!(this.pattern_1 == other.pattern_1))
      return false;
    if (!(this.timeZone_1 == other.timeZone_1))
      return false;
    return true;
  }
}
class Room extends Enum {}
class ListStyle extends Enum {}
class PaintSettings {
  constructor(languageTag, timeZoneId, uses24Hours, isRightToLeft, fontScale, roles, isContrastRaised, isBold) {
    isContrastRaised = isContrastRaised === VOID ? false : isContrastRaised;
    isBold = isBold === VOID ? false : isBold;
    this.languageTag_1 = languageTag;
    this.timeZoneId_1 = timeZoneId;
    this.uses24Hours_1 = uses24Hours;
    this.isRightToLeft_1 = isRightToLeft;
    this.fontScale_1 = fontScale;
    this.roles_1 = roles;
    this.isContrastRaised_1 = isContrastRaised;
    this.isBold_1 = isBold;
  }
  toString() {
    return 'PaintSettings(languageTag=' + this.languageTag_1 + ', timeZoneId=' + this.timeZoneId_1 + ', uses24Hours=' + this.uses24Hours_1 + ', isRightToLeft=' + this.isRightToLeft_1 + ', fontScale=' + this.fontScale_1 + ', roles=' + toString_1(this.roles_1) + ', isContrastRaised=' + this.isContrastRaised_1 + ', isBold=' + this.isBold_1 + ')';
  }
  hashCode() {
    var result = getStringHashCode(this.languageTag_1);
    result = imul_0(result, 31) + getStringHashCode(this.timeZoneId_1) | 0;
    result = imul_0(result, 31) + getBooleanHashCode(this.uses24Hours_1) | 0;
    result = imul_0(result, 31) + getBooleanHashCode(this.isRightToLeft_1) | 0;
    result = imul_0(result, 31) + getNumberHashCode(this.fontScale_1) | 0;
    result = imul_0(result, 31) + hashCode_0(this.roles_1) | 0;
    result = imul_0(result, 31) + getBooleanHashCode(this.isContrastRaised_1) | 0;
    result = imul_0(result, 31) + getBooleanHashCode(this.isBold_1) | 0;
    return result;
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof PaintSettings))
      return false;
    if (!(this.languageTag_1 === other.languageTag_1))
      return false;
    if (!(this.timeZoneId_1 === other.timeZoneId_1))
      return false;
    if (!(this.uses24Hours_1 === other.uses24Hours_1))
      return false;
    if (!(this.isRightToLeft_1 === other.isRightToLeft_1))
      return false;
    if (!equals(this.fontScale_1, other.fontScale_1))
      return false;
    if (!equals(this.roles_1, other.roles_1))
      return false;
    if (!(this.isContrastRaised_1 === other.isContrastRaised_1))
      return false;
    if (!(this.isBold_1 === other.isBold_1))
      return false;
    return true;
  }
}
class PaintRequest {
  constructor(canvas, root, notice, images, slowActions, cornerRadius, nowEpochMillis, settings, lists, tapped, isStill) {
    tapped = tapped === VOID ? emptyMap() : tapped;
    isStill = isStill === VOID ? false : isStill;
    this.canvas_1 = canvas;
    this.root_1 = root;
    this.notice_1 = notice;
    this.images_1 = images;
    this.slowActions_1 = slowActions;
    this.cornerRadius_1 = cornerRadius;
    this.nowEpochMillis_1 = nowEpochMillis;
    this.settings_1 = settings;
    this.lists_1 = lists;
    this.tapped_1 = tapped;
    this.isStill_1 = isStill;
  }
  toString() {
    return 'PaintRequest';
  }
  copy_7mgsne_k$(canvas, root, notice, images, slowActions, cornerRadius, nowEpochMillis, settings, lists, tapped, isStill) {
    return new PaintRequest(canvas, root, notice, images, slowActions, cornerRadius, nowEpochMillis, settings, lists, tapped, isStill);
  }
  copy$default_xgwfq1_k$(canvas, root, notice, images, slowActions, cornerRadius, nowEpochMillis, settings, lists, tapped, isStill, $super) {
    canvas = canvas === VOID ? this.canvas_1 : canvas;
    root = root === VOID ? this.root_1 : root;
    notice = notice === VOID ? this.notice_1 : notice;
    images = images === VOID ? this.images_1 : images;
    slowActions = slowActions === VOID ? this.slowActions_1 : slowActions;
    cornerRadius = cornerRadius === VOID ? this.cornerRadius_1 : cornerRadius;
    nowEpochMillis = nowEpochMillis === VOID ? this.nowEpochMillis_1 : nowEpochMillis;
    settings = settings === VOID ? this.settings_1 : settings;
    lists = lists === VOID ? this.lists_1 : lists;
    tapped = tapped === VOID ? this.tapped_1 : tapped;
    isStill = isStill === VOID ? this.isStill_1 : isStill;
    return $super === VOID ? this.copy_7mgsne_k$(canvas, root, notice, images, slowActions, cornerRadius, nowEpochMillis, settings, lists, tapped, isStill) : $super.copy_7mgsne_k$.call(this, canvas, root, notice, images, slowActions, cornerRadius, nowEpochMillis, settings, lists, tapped, isStill);
  }
  hashCode() {
    var result = this.canvas_1.hashCode();
    result = imul_0(result, 31) + (this.root_1 == null ? 0 : this.root_1.hashCode()) | 0;
    result = imul_0(result, 31) + (this.notice_1 == null ? 0 : this.notice_1.hashCode()) | 0;
    result = imul_0(result, 31) + hashCode_0(this.images_1) | 0;
    result = imul_0(result, 31) + hashCode_0(this.slowActions_1) | 0;
    result = imul_0(result, 31) + getNumberHashCode(this.cornerRadius_1) | 0;
    result = imul_0(result, 31) + this.nowEpochMillis_1.hashCode() | 0;
    result = imul_0(result, 31) + this.settings_1.hashCode() | 0;
    result = imul_0(result, 31) + this.lists_1.hashCode() | 0;
    result = imul_0(result, 31) + hashCode_0(this.tapped_1) | 0;
    result = imul_0(result, 31) + getBooleanHashCode(this.isStill_1) | 0;
    return result;
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof PaintRequest))
      return false;
    if (!this.canvas_1.equals(other.canvas_1))
      return false;
    if (!equals(this.root_1, other.root_1))
      return false;
    if (!equals(this.notice_1, other.notice_1))
      return false;
    if (!equals(this.images_1, other.images_1))
      return false;
    if (!equals(this.slowActions_1, other.slowActions_1))
      return false;
    if (!equals(this.cornerRadius_1, other.cornerRadius_1))
      return false;
    if (!equalsLong(this.nowEpochMillis_1, other.nowEpochMillis_1))
      return false;
    if (!this.settings_1.equals(other.settings_1))
      return false;
    if (!this.lists_1.equals(other.lists_1))
      return false;
    if (!equals(this.tapped_1, other.tapped_1))
      return false;
    if (!(this.isStill_1 === other.isStill_1))
      return false;
    return true;
  }
}
class Plot {
  constructor($outer, box) {
    this.$this_1 = $outer;
    this.box_1 = box;
    this.band_1 = get_width(this.box_1) / this.$this_1.names_1.get_size_woubt6_k$();
    var tmp = this;
    var tmp_0;
    var tmp_1;
    var tmp_2 = this.$this_1.chart_1.marks_1;
    if (tmp_2 instanceof Line_0) {
      tmp_1 = true;
    } else {
      tmp_1 = equals(this.$this_1.chart_1.marks_1, Area_instance);
    }
    if (tmp_1) {
      var tmp0_safe_receiver = this.$this_1.chart_1.annotation_1;
      var tmp1_elvis_lhs = tmp0_safe_receiver == null ? null : tmp0_safe_receiver.dot_1;
      tmp_0 = tmp1_elvis_lhs == null ? 0.0 : tmp1_elvis_lhs;
    } else {
      tmp_0 = 0.0;
    }
    tmp.margin_1 = tmp_0;
  }
  y_ddyr3h_k$(value) {
    return this.box_1.bottom_1 - fractionOf(this.$this_1.ySpan_1, value) * get_height(this.box_1);
  }
  x_3qs74x_k$(value, span) {
    return this.box_1.left_1 + this.margin_1 + fractionOf(span, value) * (get_width(this.box_1) - 2 * this.margin_1);
  }
  middleOfBand_848tjr_k$(index) {
    return this.box_1.left_1 + this.band_1 * (index + 0.5);
  }
  xOfPoint_te8nqh_k$(index) {
    var it = this.$this_1.chart_1.points_1.get_c1px32_k$(index);
    return !(it.x_1 == null) && !(this.$this_1.xSpan_1 == null) ? this.x_3qs74x_k$(it.x_1, this.$this_1.xSpan_1) : this.middleOfBand_848tjr_k$(this.$this_1.sharesBands_1 ? this.$this_1.names_1.indexOf_si1fv9_k$(it.label_1) : index);
  }
}
class sam$kotlin_Comparator$0_0 {
  constructor(function_0) {
    this.function_1 = function_0;
  }
  compare_bczr_k$(a, b) {
    return this.function_1(a, b);
  }
  compare(a, b) {
    return this.compare_bczr_k$(a, b);
  }
  getFunctionDelegate_jtodtf_k$() {
    return this.function_1;
  }
  equals(other) {
    var tmp;
    if (!(other == null) ? isInterface(other, Comparator) : false) {
      var tmp_0;
      if (!(other == null) ? isInterface(other, FunctionAdapter) : false) {
        tmp_0 = equals(this.getFunctionDelegate_jtodtf_k$(), other.getFunctionDelegate_jtodtf_k$());
      } else {
        tmp_0 = false;
      }
      tmp = tmp_0;
    } else {
      tmp = false;
    }
    return tmp;
  }
  hashCode() {
    return hashCode_0(this.getFunctionDelegate_jtodtf_k$());
  }
}
class ChartView {
  constructor(chart, color, label, inside, services) {
    this.chart_1 = chart;
    this.color_1 = color;
    this.label_1 = label;
    this.inside_1 = inside;
    this.services_1 = services;
    var tmp = this;
    var tmp0_elvis_lhs = this.color_1;
    tmp.paint_1 = tmp0_elvis_lhs == null ? get_paint(this.inside_1.role_wr68n8_k$('primary')) : tmp0_elvis_lhs;
    var tmp_0 = this;
    tmp_0.seen_1 = ChartView$seen$lambda;
    var tmp_1 = this;
    var tmp0_elvis_lhs_0 = this.chart_1.axisColor_1;
    tmp_1.axis_1 = tmp0_elvis_lhs_0 == null ? this.inside_1.role_wr68n8_k$('onSurfaceVariant') : tmp0_elvis_lhs_0;
    var tmp_2 = this;
    var tmp_3;
    if (this.chart_1.get_hasSeries_3s6xoo_k$()) {
      var tmp_4;
      var tmp_5 = this.chart_1.marks_1;
      if (tmp_5 instanceof Bars) {
        tmp_4 = true;
      } else {
        tmp_4 = equals(this.chart_1.marks_1, Area_instance);
      }
      tmp_3 = tmp_4;
    } else {
      tmp_3 = false;
    }
    tmp_2.isStacked_1 = tmp_3;
    this.sharesBands_1 = this.chart_1.get_hasSeries_3s6xoo_k$() || equals(this.chart_1.marks_1, Points_instance);
    var tmp_6 = this;
    var this_0 = this.chart_1.points_1;
    var destination = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(this_0, 10));
    var _iterator__ex2g4s = this_0.iterator_jk1svi_k$();
    while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
      var item = _iterator__ex2g4s.next_20eer_k$();
      var tmp$ret$2 = item.label_1;
      destination.add_utx5q5_k$(tmp$ret$2);
    }
    tmp_6.names_1 = this.sharesBands_1 ? distinct(destination) : destination;
    var tmp_7 = this;
    var sums = HashMap.new_kotlin_collections_HashMap_2a5kxx_k$();
    var this_1 = this.chart_1.points_1;
    var destination_0 = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(this_1, 10));
    var _iterator__ex2g4s_0 = this_1.iterator_jk1svi_k$();
    while (_iterator__ex2g4s_0.hasNext_bitz1p_k$()) {
      var item_0 = _iterator__ex2g4s_0.next_20eer_k$();
      var key = to(item_0.label_1, item_0.y_1 < 0);
      var tmp_8;
      if (this.isStacked_1) {
        var tmp0_elvis_lhs_1 = sums.get_wei43m_k$(key);
        var this_2 = tmp0_elvis_lhs_1 == null ? 0.0 : tmp0_elvis_lhs_1;
        var value = this_2 + item_0.y_1;
        sums.put_4fpzoq_k$(key, value);
        tmp_8 = this_2;
      } else {
        tmp_8 = this.chart_1.baseline_1;
      }
      var tmp$ret$9 = tmp_8;
      destination_0.add_utx5q5_k$(tmp$ret$9);
    }
    tmp_7.floors_1 = destination_0;
    var tmp_9 = this;
    var this_3 = this.chart_1.points_1;
    var destination_1 = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(this_3, 10));
    var index = 0;
    var _iterator__ex2g4s_1 = this_3.iterator_jk1svi_k$();
    while (_iterator__ex2g4s_1.hasNext_bitz1p_k$()) {
      var item_1 = _iterator__ex2g4s_1.next_20eer_k$();
      var _unary__edvuaz = index;
      index = _unary__edvuaz + 1 | 0;
      var index_0 = checkIndexOverflow(_unary__edvuaz);
      var tmp$ret$15 = this.isStacked_1 ? this.floors_1.get_c1px32_k$(index_0) + item_1.y_1 : item_1.y_1;
      destination_1.add_utx5q5_k$(tmp$ret$15);
    }
    tmp_9.tops_1 = destination_1;
    var tmp_10 = this;
    var tmp0_elvis_lhs_2 = this.chart_1.yDomain_1;
    var tmp_11;
    if (tmp0_elvis_lhs_2 == null) {
      var it = plus(plus_0(this.tops_1, listOfNotNull_0(this.chart_1.goal_1)), 0.0);
      var tmp$ret$16 = rangeTo(min(it), max(it));
      tmp_11 = rounded(tmp$ret$16, 3);
    } else {
      tmp_11 = tmp0_elvis_lhs_2;
    }
    tmp_10.ySpan_1 = tmp_11;
    var tmp_12 = this;
    var tmp0 = this.chart_1.points_1;
    var destination_2 = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
    var _iterator__ex2g4s_2 = tmp0.iterator_jk1svi_k$();
    while (_iterator__ex2g4s_2.hasNext_bitz1p_k$()) {
      var element = _iterator__ex2g4s_2.next_20eer_k$();
      var tmp0_safe_receiver = element.x_1;
      if (tmp0_safe_receiver == null)
        null;
      else {
        destination_2.add_utx5q5_k$(tmp0_safe_receiver);
      }
    }
    var tmp_13;
    if (!destination_2.isEmpty_y1axqb_k$()) {
      tmp_13 = destination_2;
    } else {
      tmp_13 = null;
    }
    var tmp0_safe_receiver_0 = tmp_13;
    var tmp_14;
    if (tmp0_safe_receiver_0 == null) {
      tmp_14 = null;
    } else {
      var tmp_15;
      var tmp_16;
      var tmp_17 = this.chart_1.marks_1;
      if (tmp_17 instanceof Line_0) {
        tmp_16 = true;
      } else {
        tmp_16 = equals(this.chart_1.marks_1, Area_instance);
      }
      if (tmp_16) {
        tmp_15 = rangeTo(min(tmp0_safe_receiver_0), max(tmp0_safe_receiver_0));
      } else {
        var a = min(tmp0_safe_receiver_0);
        var tmp$ret$30 = Math.min(a, 0.0);
        tmp_15 = rounded(rangeTo(tmp$ret$30, max(tmp0_safe_receiver_0)), 3);
      }
      tmp_14 = tmp_15;
    }
    tmp_12.xSpan_1 = tmp_14;
    var tmp_18 = this;
    tmp_18.view_1 = new View(this.services_1.budget_1, ChartView$view$lambda(this));
  }
}
class Point {
  constructor(x, y) {
    this.x_1 = x;
    this.y_1 = y;
  }
}
class Companion_18 {
  moved_51y92r_k$(x, y) {
    return new Affine(VOID, VOID, VOID, VOID, x, y);
  }
  scaled_y2xbfq_k$(x, y) {
    return new Affine(x, VOID, VOID, y);
  }
  scaled$default_7msbkm_k$(x, y, $super) {
    y = y === VOID ? x : y;
    return $super === VOID ? this.scaled_y2xbfq_k$(x, y) : $super.scaled_y2xbfq_k$.call(this, x, y);
  }
  rotated_a7ovan_k$(degrees) {
    var angle = degrees * 3.141592653589793 / 180;
    var tmp = Math.cos(angle);
    var tmp_0 = Math.sin(angle);
    var tmp_1 = -Math.sin(angle);
    var tmp$ret$3 = Math.cos(angle);
    return new Affine(tmp, tmp_0, tmp_1, tmp$ret$3);
  }
  mirrored_4jhrfe_k$(aroundX) {
    return new Affine(-1.0, VOID, VOID, VOID, 2 * aroundX);
  }
  around_79v178_k$(box, change) {
    return this.moved_51y92r_k$(get_centerX(box), get_centerY(box)).times_v5a0fh_k$(change).times_v5a0fh_k$(this.moved_51y92r_k$(-get_centerX(box), -get_centerY(box)));
  }
}
class Affine {
  constructor(a, b, c, d, dx, dy) {
    a = a === VOID ? 1.0 : a;
    b = b === VOID ? 0.0 : b;
    c = c === VOID ? 0.0 : c;
    d = d === VOID ? 1.0 : d;
    dx = dx === VOID ? 0.0 : dx;
    dy = dy === VOID ? 0.0 : dy;
    this.a_1 = a;
    this.b_1 = b;
    this.c_1 = c;
    this.d_1 = d;
    this.dx_1 = dx;
    this.dy_1 = dy;
  }
  get_scale_iyf28x_k$() {
    var x = this.a_1 * this.d_1 - this.b_1 * this.c_1;
    var x_0 = Math.abs(x);
    return Math.sqrt(x_0);
  }
  get_isUpright_4qejte_k$() {
    return this.b_1 === 0.0 && this.c_1 === 0.0 && this.d_1 > 0.0;
  }
  times_v5a0fh_k$(inner) {
    return new Affine(this.a_1 * inner.a_1 + this.c_1 * inner.b_1, this.b_1 * inner.a_1 + this.d_1 * inner.b_1, this.a_1 * inner.c_1 + this.c_1 * inner.d_1, this.b_1 * inner.c_1 + this.d_1 * inner.d_1, this.a_1 * inner.dx_1 + this.c_1 * inner.dy_1 + this.dx_1, this.b_1 * inner.dx_1 + this.d_1 * inner.dy_1 + this.dy_1);
  }
  get_inverse_xofmfb_k$() {
    var it = this.a_1 * this.d_1 - this.b_1 * this.c_1;
    return new Affine(this.d_1 / it, -this.b_1 / it, -this.c_1 / it, this.a_1 / it, (this.c_1 * this.dy_1 - this.d_1 * this.dx_1) / it, (this.b_1 * this.dx_1 - this.a_1 * this.dy_1) / it);
  }
  map_bruy38_k$(point) {
    return new Point(this.a_1 * point.x_1 + this.c_1 * point.y_1 + this.dx_1, this.b_1 * point.x_1 + this.d_1 * point.y_1 + this.dy_1);
  }
  map_f9vb5w_k$(box) {
    var tmp0 = this.a_1 * box.left_1;
    var b = this.a_1 * box.right_1;
    var tmp = Math.min(tmp0, b);
    var tmp0_0 = this.c_1 * box.top_1;
    var b_0 = this.c_1 * box.bottom_1;
    var left = tmp + Math.min(tmp0_0, b_0) + this.dx_1;
    var tmp0_1 = this.b_1 * box.left_1;
    var b_1 = this.b_1 * box.right_1;
    var tmp_0 = Math.min(tmp0_1, b_1);
    var tmp0_2 = this.d_1 * box.top_1;
    var b_2 = this.d_1 * box.bottom_1;
    var top = tmp_0 + Math.min(tmp0_2, b_2) + this.dy_1;
    var tmp0_3 = this.a_1 * box.left_1;
    var b_3 = this.a_1 * box.right_1;
    var tmp_1 = Math.max(tmp0_3, b_3);
    var tmp0_4 = this.c_1 * box.top_1;
    var b_4 = this.c_1 * box.bottom_1;
    var right = tmp_1 + Math.max(tmp0_4, b_4) + this.dx_1;
    var tmp0_5 = this.b_1 * box.left_1;
    var b_5 = this.b_1 * box.right_1;
    var tmp_2 = Math.max(tmp0_5, b_5);
    var tmp0_6 = this.d_1 * box.top_1;
    var b_6 = this.d_1 * box.bottom_1;
    var bottom = tmp_2 + Math.max(tmp0_6, b_6) + this.dy_1;
    return isFinite(left) && isFinite(top) && isFinite(right) && isFinite(bottom) ? new Box(left, top, right, bottom) : new Box(0.0, 0.0, 0.0, 0.0);
  }
  toString() {
    return 'Affine(a=' + this.a_1 + ', b=' + this.b_1 + ', c=' + this.c_1 + ', d=' + this.d_1 + ', dx=' + this.dx_1 + ', dy=' + this.dy_1 + ')';
  }
  hashCode() {
    var result = getNumberHashCode(this.a_1);
    result = imul_0(result, 31) + getNumberHashCode(this.b_1) | 0;
    result = imul_0(result, 31) + getNumberHashCode(this.c_1) | 0;
    result = imul_0(result, 31) + getNumberHashCode(this.d_1) | 0;
    result = imul_0(result, 31) + getNumberHashCode(this.dx_1) | 0;
    result = imul_0(result, 31) + getNumberHashCode(this.dy_1) | 0;
    return result;
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof Affine))
      return false;
    if (!equals(this.a_1, other.a_1))
      return false;
    if (!equals(this.b_1, other.b_1))
      return false;
    if (!equals(this.c_1, other.c_1))
      return false;
    if (!equals(this.d_1, other.d_1))
      return false;
    if (!equals(this.dx_1, other.dx_1))
      return false;
    if (!equals(this.dy_1, other.dy_1))
      return false;
    return true;
  }
}
class Solid {
  constructor(color) {
    this.color_1 = color;
  }
  get_colors_c05661_k$() {
    return listOf(this.color_1);
  }
  toString() {
    return 'Solid(color=' + this.color_1 + ')';
  }
  hashCode() {
    return this.color_1;
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof Solid))
      return false;
    if (!(this.color_1 === other.color_1))
      return false;
    return true;
  }
}
class Linear {
  constructor(fromX, fromY, toX, toY, colors, places) {
    this.fromX_1 = fromX;
    this.fromY_1 = fromY;
    this.toX_1 = toX;
    this.toY_1 = toY;
    this.colors_1 = colors;
    this.places_1 = places;
  }
  get_colors_c05661_k$() {
    return this.colors_1;
  }
  copy_1bmz36_k$(fromX, fromY, toX, toY, colors, places) {
    return new Linear(fromX, fromY, toX, toY, colors, places);
  }
  copy$default_b0gupx_k$(fromX, fromY, toX, toY, colors, places, $super) {
    fromX = fromX === VOID ? this.fromX_1 : fromX;
    fromY = fromY === VOID ? this.fromY_1 : fromY;
    toX = toX === VOID ? this.toX_1 : toX;
    toY = toY === VOID ? this.toY_1 : toY;
    colors = colors === VOID ? this.colors_1 : colors;
    places = places === VOID ? this.places_1 : places;
    return $super === VOID ? this.copy_1bmz36_k$(fromX, fromY, toX, toY, colors, places) : $super.copy_1bmz36_k$.call(this, fromX, fromY, toX, toY, colors, places);
  }
  toString() {
    return 'Linear(fromX=' + this.fromX_1 + ', fromY=' + this.fromY_1 + ', toX=' + this.toX_1 + ', toY=' + this.toY_1 + ', colors=' + toString_1(this.colors_1) + ', places=' + toString_1(this.places_1) + ')';
  }
  hashCode() {
    var result = getNumberHashCode(this.fromX_1);
    result = imul_0(result, 31) + getNumberHashCode(this.fromY_1) | 0;
    result = imul_0(result, 31) + getNumberHashCode(this.toX_1) | 0;
    result = imul_0(result, 31) + getNumberHashCode(this.toY_1) | 0;
    result = imul_0(result, 31) + hashCode_0(this.colors_1) | 0;
    result = imul_0(result, 31) + hashCode_0(this.places_1) | 0;
    return result;
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof Linear))
      return false;
    if (!equals(this.fromX_1, other.fromX_1))
      return false;
    if (!equals(this.fromY_1, other.fromY_1))
      return false;
    if (!equals(this.toX_1, other.toX_1))
      return false;
    if (!equals(this.toY_1, other.toY_1))
      return false;
    if (!equals(this.colors_1, other.colors_1))
      return false;
    if (!equals(this.places_1, other.places_1))
      return false;
    return true;
  }
}
class Radial {
  constructor(x, y, radius, colors, places) {
    this.x_1 = x;
    this.y_1 = y;
    this.radius_1 = radius;
    this.colors_1 = colors;
    this.places_1 = places;
  }
  get_colors_c05661_k$() {
    return this.colors_1;
  }
  copy_h8i434_k$(x, y, radius, colors, places) {
    return new Radial(x, y, radius, colors, places);
  }
  copy$default_bwog5q_k$(x, y, radius, colors, places, $super) {
    x = x === VOID ? this.x_1 : x;
    y = y === VOID ? this.y_1 : y;
    radius = radius === VOID ? this.radius_1 : radius;
    colors = colors === VOID ? this.colors_1 : colors;
    places = places === VOID ? this.places_1 : places;
    return $super === VOID ? this.copy_h8i434_k$(x, y, radius, colors, places) : $super.copy_h8i434_k$.call(this, x, y, radius, colors, places);
  }
  toString() {
    return 'Radial(x=' + this.x_1 + ', y=' + this.y_1 + ', radius=' + this.radius_1 + ', colors=' + toString_1(this.colors_1) + ', places=' + toString_1(this.places_1) + ')';
  }
  hashCode() {
    var result = getNumberHashCode(this.x_1);
    result = imul_0(result, 31) + getNumberHashCode(this.y_1) | 0;
    result = imul_0(result, 31) + getNumberHashCode(this.radius_1) | 0;
    result = imul_0(result, 31) + hashCode_0(this.colors_1) | 0;
    result = imul_0(result, 31) + hashCode_0(this.places_1) | 0;
    return result;
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof Radial))
      return false;
    if (!equals(this.x_1, other.x_1))
      return false;
    if (!equals(this.y_1, other.y_1))
      return false;
    if (!equals(this.radius_1, other.radius_1))
      return false;
    if (!equals(this.colors_1, other.colors_1))
      return false;
    if (!equals(this.places_1, other.places_1))
      return false;
    return true;
  }
}
class Sweep {
  constructor(x, y, colors, places) {
    this.x_1 = x;
    this.y_1 = y;
    this.colors_1 = colors;
    this.places_1 = places;
  }
  get_colors_c05661_k$() {
    return this.colors_1;
  }
  copy_cmng0y_k$(x, y, colors, places) {
    return new Sweep(x, y, colors, places);
  }
  copy$default_6jwbdm_k$(x, y, colors, places, $super) {
    x = x === VOID ? this.x_1 : x;
    y = y === VOID ? this.y_1 : y;
    colors = colors === VOID ? this.colors_1 : colors;
    places = places === VOID ? this.places_1 : places;
    return $super === VOID ? this.copy_cmng0y_k$(x, y, colors, places) : $super.copy_cmng0y_k$.call(this, x, y, colors, places);
  }
  toString() {
    return 'Sweep(x=' + this.x_1 + ', y=' + this.y_1 + ', colors=' + toString_1(this.colors_1) + ', places=' + toString_1(this.places_1) + ')';
  }
  hashCode() {
    var result = getNumberHashCode(this.x_1);
    result = imul_0(result, 31) + getNumberHashCode(this.y_1) | 0;
    result = imul_0(result, 31) + hashCode_0(this.colors_1) | 0;
    result = imul_0(result, 31) + hashCode_0(this.places_1) | 0;
    return result;
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof Sweep))
      return false;
    if (!equals(this.x_1, other.x_1))
      return false;
    if (!equals(this.y_1, other.y_1))
      return false;
    if (!equals(this.colors_1, other.colors_1))
      return false;
    if (!equals(this.places_1, other.places_1))
      return false;
    return true;
  }
}
class Mesh {
  constructor(box, columns, colors) {
    this.box_1 = box;
    this.columns_1 = columns;
    this.colors_1 = colors;
  }
  get_colors_c05661_k$() {
    return this.colors_1;
  }
  copy_yp1047_k$(box, columns, colors) {
    return new Mesh(box, columns, colors);
  }
  copy$default_e4bpc3_k$(box, columns, colors, $super) {
    box = box === VOID ? this.box_1 : box;
    columns = columns === VOID ? this.columns_1 : columns;
    colors = colors === VOID ? this.colors_1 : colors;
    return $super === VOID ? this.copy_yp1047_k$(box, columns, colors) : $super.copy_yp1047_k$.call(this, box, columns, colors);
  }
  toString() {
    return 'Mesh(box=' + this.box_1.toString() + ', columns=' + this.columns_1 + ', colors=' + toString_1(this.colors_1) + ')';
  }
  hashCode() {
    var result = this.box_1.hashCode();
    result = imul_0(result, 31) + this.columns_1 | 0;
    result = imul_0(result, 31) + hashCode_0(this.colors_1) | 0;
    return result;
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof Mesh))
      return false;
    if (!this.box_1.equals(other.box_1))
      return false;
    if (!(this.columns_1 === other.columns_1))
      return false;
    if (!equals(this.colors_1, other.colors_1))
      return false;
    return true;
  }
}
class Outline {}
function get_cost() {
  return 1;
}
function inked(stroke) {
  var tmp0_safe_receiver = this instanceof Drawn ? this : null;
  var tmp1_elvis_lhs = tmp0_safe_receiver == null ? null : tmp0_safe_receiver.get_polygons_migibi_k$();
  var tmp;
  if (tmp1_elvis_lhs == null) {
    var $this$run = this.get_bounds_bj99ku_k$();
    var tmp$ret$0 = listOf_0([new Point($this$run.left_1, $this$run.top_1), new Point($this$run.right_1, $this$run.top_1), new Point($this$run.right_1, $this$run.bottom_1), new Point($this$run.left_1, $this$run.bottom_1), new Point($this$run.left_1, $this$run.top_1)]);
    tmp = listOf(tmp$ret$0);
  } else {
    tmp = tmp1_elvis_lhs;
  }
  var parts = tmp;
  if (stroke == null) {
    var destination = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(parts, 10));
    var _iterator__ex2g4s = parts.iterator_jk1svi_k$();
    while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
      var item = _iterator__ex2g4s.next_20eer_k$();
      var tmp0 = plus(item, item.get_c1px32_k$(0));
      var tmp$ret$5;
      $l$block: {
        var iterator = tmp0.iterator_jk1svi_k$();
        if (!iterator.hasNext_bitz1p_k$()) {
          tmp$ret$5 = emptyList();
          break $l$block;
        }
        var result = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
        var current = iterator.next_20eer_k$();
        while (iterator.hasNext_bitz1p_k$()) {
          var next = iterator.next_20eer_k$();
          var a = current;
          var tmp$ret$7 = a.x_1 * next.y_1 - next.x_1 * a.y_1;
          result.add_utx5q5_k$(tmp$ret$7);
          current = next;
        }
        tmp$ret$5 = result;
      }
      var tmp$ret$4 = sum_0(tmp$ret$5);
      destination.add_utx5q5_k$(tmp$ret$4);
    }
    var x = sum_0(destination);
    var tmp0_0 = Math.abs(x) / 2;
    var tmp_0 = get_width(this.get_bounds_bj99ku_k$()) * get_height(this.get_bounds_bj99ku_k$());
    var tmp0_1 = samples(this.get_bounds_bj99ku_k$());
    var tmp$ret$9;
    $l$block_0: {
      var tmp_1;
      if (isInterface(tmp0_1, Collection)) {
        tmp_1 = tmp0_1.isEmpty_y1axqb_k$();
      } else {
        tmp_1 = false;
      }
      if (tmp_1) {
        tmp$ret$9 = 0;
        break $l$block_0;
      }
      var count = 0;
      var _iterator__ex2g4s_0 = tmp0_1.iterator_jk1svi_k$();
      while (_iterator__ex2g4s_0.hasNext_bitz1p_k$()) {
        var element = _iterator__ex2g4s_0.next_20eer_k$();
        if (this.holds_cqw34s_k$(element)) {
          count = count + 1 | 0;
          checkCountOverflow(count);
        }
      }
      tmp$ret$9 = count;
    }
    var b = tmp_0 * tmp$ret$9 / 9;
    return Math.max(tmp0_0, b);
  }
  var cap = stroke.cap_1.equals(Cap_Butt_getInstance()) ? 0.0 : stroke.width_1;
  var tmp2_safe_receiver = stroke.trim_1;
  var tmp_2;
  if (tmp2_safe_receiver == null) {
    tmp_2 = null;
  } else {
    tmp_2 = tmp2_safe_receiver.to_1 - tmp2_safe_receiver.from_1;
  }
  var tmp3_elvis_lhs = tmp_2;
  var tmp_3 = tmp3_elvis_lhs == null ? 1.0 : tmp3_elvis_lhs;
  var destination_0 = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(parts, 10));
  var _iterator__ex2g4s_1 = parts.iterator_jk1svi_k$();
  while (_iterator__ex2g4s_1.hasNext_bitz1p_k$()) {
    var item_0 = _iterator__ex2g4s_1.next_20eer_k$();
    var tmp$ret$17;
    $l$block_1: {
      var iterator_0 = item_0.iterator_jk1svi_k$();
      if (!iterator_0.hasNext_bitz1p_k$()) {
        tmp$ret$17 = emptyList();
        break $l$block_1;
      }
      var result_0 = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
      var current_0 = iterator_0.next_20eer_k$();
      while (iterator_0.hasNext_bitz1p_k$()) {
        var next_0 = iterator_0.next_20eer_k$();
        var a_0 = current_0;
        var tmp0_2 = next_0.x_1 - a_0.x_1;
        var y = next_0.y_1 - a_0.y_1;
        var tmp$ret$19 = hypot(tmp0_2, y);
        result_0.add_utx5q5_k$(tmp$ret$19);
        current_0 = next_0;
      }
      tmp$ret$17 = result_0;
    }
    var tmp$ret$16 = sum_0(tmp$ret$17);
    destination_0.add_utx5q5_k$(tmp$ret$16);
  }
  var rest = tmp_3 * sum_0(destination_0);
  if (stroke.dash_1.isEmpty_y1axqb_k$())
    return stroke.width_1 * (rest + cap);
  var this_0 = stroke.dash_1;
  var tmp_4;
  if ((this_0.get_size_woubt6_k$() % 2 | 0) === 1) {
    tmp_4 = this_0;
  } else {
    tmp_4 = null;
  }
  var tmp0_elvis_lhs = tmp_4;
  var tmp$ret$23 = tmp0_elvis_lhs == null ? emptyList() : tmp0_elvis_lhs;
  var pattern = plus_0(stroke.dash_1, tmp$ret$23);
  var x_0 = rest / sum_0(pattern);
  var this_1 = Math.floor(x_0);
  rest = rest - this_1 * sum_0(pattern);
  var rounds = this_1;
  var destination_1 = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(pattern, 10));
  var index = 0;
  var _iterator__ex2g4s_2 = pattern.iterator_jk1svi_k$();
  while (_iterator__ex2g4s_2.hasNext_bitz1p_k$()) {
    var item_1 = _iterator__ex2g4s_2.next_20eer_k$();
    var _unary__edvuaz = index;
    index = _unary__edvuaz + 1 | 0;
    var tmp_5;
    if ((checkIndexOverflow(_unary__edvuaz) % 2 | 0) === 0) {
      var tmp_6 = rounds * (item_1 + cap);
      var tmp_7;
      if (rest >= 0) {
        var b_0 = rest;
        tmp_7 = Math.min(item_1, b_0) + cap;
      } else {
        tmp_7 = 0.0;
      }
      tmp_5 = tmp_6 + tmp_7;
    } else {
      tmp_5 = 0.0;
    }
    var this_2 = tmp_5;
    rest = rest - item_1;
    destination_1.add_utx5q5_k$(this_2);
  }
  return stroke.width_1 * sum_0(destination_1);
}
class Rounded {
  constructor(bounds, radius, corners) {
    radius = radius === VOID ? 0.0 : radius;
    corners = corners === VOID ? null : corners;
    this.bounds_1 = bounds;
    this.radius_1 = radius;
    this.corners_1 = corners;
  }
  get_bounds_bj99ku_k$() {
    return this.bounds_1;
  }
  holds_cqw34s_k$(point) {
    return outside(this, point) <= 0;
  }
  distanceTo_mtjhb4_k$(point) {
    var x = outside(this, point);
    return Math.abs(x);
  }
  toString() {
    return 'Rounded(bounds=' + this.bounds_1.toString() + ', radius=' + this.radius_1 + ', corners=' + toString_0(this.corners_1) + ')';
  }
  hashCode() {
    var result = this.bounds_1.hashCode();
    result = imul_0(result, 31) + getNumberHashCode(this.radius_1) | 0;
    result = imul_0(result, 31) + (this.corners_1 == null ? 0 : hashCode_0(this.corners_1)) | 0;
    return result;
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof Rounded))
      return false;
    if (!this.bounds_1.equals(other.bounds_1))
      return false;
    if (!equals(this.radius_1, other.radius_1))
      return false;
    if (!equals(this.corners_1, other.corners_1))
      return false;
    return true;
  }
}
class Oval {
  constructor(bounds) {
    this.bounds_1 = bounds;
  }
  get_bounds_bj99ku_k$() {
    return this.bounds_1;
  }
  holds_cqw34s_k$(point) {
    return reach(this, point) <= 1;
  }
  distanceTo_mtjhb4_k$(point) {
    var x = reach(this, point) - 1;
    var tmp = Math.abs(x);
    var tmp0 = get_width(this.bounds_1);
    var b = get_height(this.bounds_1);
    return tmp * Math.min(tmp0, b) / 2;
  }
  toString() {
    return 'Oval(bounds=' + this.bounds_1.toString() + ')';
  }
  hashCode() {
    return this.bounds_1.hashCode();
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof Oval))
      return false;
    if (!this.bounds_1.equals(other.bounds_1))
      return false;
    return true;
  }
}
class Drawn {
  constructor(segments) {
    this.segments_1 = segments;
    var tmp = this;
    var tmp0 = this.segments_1;
    var destination = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
    var _iterator__ex2g4s = tmp0.iterator_jk1svi_k$();
    while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
      var element = _iterator__ex2g4s.next_20eer_k$();
      var tmp0_safe_receiver = element.get_reach_ixwjey_k$();
      if (tmp0_safe_receiver == null)
        null;
      else {
        destination.add_utx5q5_k$(tmp0_safe_receiver);
      }
    }
    var tmp$ret$7;
    $l$block: {
      var iterator = destination.iterator_jk1svi_k$();
      if (!iterator.hasNext_bitz1p_k$()) {
        tmp$ret$7 = null;
        break $l$block;
      }
      var accumulator = iterator.next_20eer_k$();
      while (iterator.hasNext_bitz1p_k$()) {
        var tmp0_0 = accumulator;
        var p1 = iterator.next_20eer_k$();
        accumulator = with_0(tmp0_0, p1);
      }
      tmp$ret$7 = accumulator;
    }
    var tmp0_elvis_lhs = tmp$ret$7;
    tmp.bounds_1 = tmp0_elvis_lhs == null ? new Box(0.0, 0.0, 0.0, 0.0) : tmp0_elvis_lhs;
    var tmp_0 = this;
    var tmp_1 = LazyThreadSafetyMode_PUBLICATION_getInstance();
    tmp_0.polygons$delegate_1 = lazy(tmp_1, Outline$Drawn$polygons$delegate$lambda(this));
  }
  get_bounds_bj99ku_k$() {
    return this.bounds_1;
  }
  get_cost_wok8ba_k$() {
    return 1 + (this.segments_1.get_size_woubt6_k$() / 2 | 0) | 0;
  }
  get_polygons_migibi_k$() {
    var tmp0 = this.polygons$delegate_1;
    var tmp = KProperty1;
    return tmp0.get_value_j01efc_k$();
  }
  holds_cqw34s_k$(point) {
    var tmp;
    if (holds(this.bounds_1, point)) {
      var this_0 = this.get_polygons_migibi_k$();
      var sum = new Long(0, 0);
      var _iterator__ex2g4s = this_0.iterator_jk1svi_k$();
      while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
        var element = _iterator__ex2g4s.next_20eer_k$();
        var tmp_0 = sum;
        var this_1 = get_indices_0(element);
        var sum_0 = new Long(0, 0);
        var inductionVariable = this_1.first_1;
        var last = this_1.last_1;
        if (inductionVariable <= last)
          do {
            var element_0 = inductionVariable;
            inductionVariable = inductionVariable + 1 | 0;
            var tmp_1 = sum_0;
            var index = element_0;
            var a = element.get_c1px32_k$(index);
            var b = element.get_c1px32_k$((index + 1 | 0) % element.get_size_woubt6_k$() | 0);
            var side = (b.x_1 - a.x_1) * (point.y_1 - a.y_1) - (point.x_1 - a.x_1) * (b.y_1 - a.y_1);
            var tmp$ret$3 = a.y_1 <= point.y_1 && b.y_1 > point.y_1 && side > 0 ? new Long(1, 0) : a.y_1 > point.y_1 && b.y_1 <= point.y_1 && side < 0 ? new Long(-1, -1) : new Long(0, 0);
            sum_0 = add(tmp_1, tmp$ret$3);
          }
           while (!(element_0 === last));
        var tmp$ret$1 = sum_0;
        sum = add(tmp_0, tmp$ret$1);
      }
      var tmp$ret$0 = sum;
      tmp = !equalsLong(tmp$ret$0, new Long(0, 0));
    } else {
      tmp = false;
    }
    return tmp;
  }
  distanceTo_mtjhb4_k$(point) {
    var tmp0 = this.get_polygons_migibi_k$();
    var tmp$ret$0;
    $l$block: {
      var iterator = tmp0.iterator_jk1svi_k$();
      if (!iterator.hasNext_bitz1p_k$()) {
        tmp$ret$0 = null;
        break $l$block;
      }
      var tmp0_0 = iterator.next_20eer_k$();
      var tmp$ret$2;
      $l$block_0: {
        var iterator_0 = tmp0_0.iterator_jk1svi_k$();
        if (!iterator_0.hasNext_bitz1p_k$()) {
          tmp$ret$2 = emptyList();
          break $l$block_0;
        }
        var result = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
        var current = iterator_0.next_20eer_k$();
        while (iterator_0.hasNext_bitz1p_k$()) {
          var next = iterator_0.next_20eer_k$();
          var a = current;
          var _destruct__k2r9zo = to(next.x_1 - a.x_1, next.y_1 - a.y_1);
          var wide = _destruct__k2r9zo.component1_7eebsc_k$();
          var tall = _destruct__k2r9zo.component2_7eebsb_k$();
          var tmp = (point.x_1 - a.x_1) * wide + (point.y_1 - a.y_1) * tall;
          var a_0 = wide * wide + tall * tall;
          var tmp$ret$5 = Math.max(a_0, 1.0E-9);
          var along = coerceIn(tmp / tmp$ret$5, 0.0, 1.0);
          var tmp0_1 = a.x_1 + along * wide - point.x_1;
          var y = a.y_1 + along * tall - point.y_1;
          var tmp$ret$4 = hypot(tmp0_1, y);
          result.add_utx5q5_k$(tmp$ret$4);
          current = next;
        }
        tmp$ret$2 = result;
      }
      var minValue = min_0(tmp$ret$2);
      while (iterator.hasNext_bitz1p_k$()) {
        var tmp0_2 = iterator.next_20eer_k$();
        var tmp$ret$8;
        $l$block_1: {
          var iterator_1 = tmp0_2.iterator_jk1svi_k$();
          if (!iterator_1.hasNext_bitz1p_k$()) {
            tmp$ret$8 = emptyList();
            break $l$block_1;
          }
          var result_0 = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
          var current_0 = iterator_1.next_20eer_k$();
          while (iterator_1.hasNext_bitz1p_k$()) {
            var next_0 = iterator_1.next_20eer_k$();
            var a_1 = current_0;
            var _destruct__k2r9zo_0 = to(next_0.x_1 - a_1.x_1, next_0.y_1 - a_1.y_1);
            var wide_0 = _destruct__k2r9zo_0.component1_7eebsc_k$();
            var tall_0 = _destruct__k2r9zo_0.component2_7eebsb_k$();
            var tmp_0 = (point.x_1 - a_1.x_1) * wide_0 + (point.y_1 - a_1.y_1) * tall_0;
            var a_2 = wide_0 * wide_0 + tall_0 * tall_0;
            var tmp$ret$11 = Math.max(a_2, 1.0E-9);
            var along_0 = coerceIn(tmp_0 / tmp$ret$11, 0.0, 1.0);
            var tmp0_3 = a_1.x_1 + along_0 * wide_0 - point.x_1;
            var y_0 = a_1.y_1 + along_0 * tall_0 - point.y_1;
            var tmp$ret$10 = hypot(tmp0_3, y_0);
            result_0.add_utx5q5_k$(tmp$ret$10);
            current_0 = next_0;
          }
          tmp$ret$8 = result_0;
        }
        var v = min_0(tmp$ret$8);
        var a_3 = minValue;
        minValue = Math.min(a_3, v);
      }
      tmp$ret$0 = minValue;
    }
    var tmp0_elvis_lhs = tmp$ret$0;
    return tmp0_elvis_lhs == null ? Infinity : tmp0_elvis_lhs;
  }
  toString() {
    return 'Drawn(segments=' + toString_1(this.segments_1) + ')';
  }
  hashCode() {
    return hashCode_0(this.segments_1);
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof Drawn))
      return false;
    if (!equals(this.segments_1, other.segments_1))
      return false;
    return true;
  }
}
class Segment {}
function at(from, share) {
  var rest = 1 - share;
  var tmp;
  if (this instanceof Move) {
    tmp = new Point(this.x_1, this.y_1);
  } else {
    if (this instanceof Line) {
      tmp = new Point(this.x_1, this.y_1);
    } else {
      if (this instanceof Quad) {
        tmp = new Point(rest * rest * from.x_1 + 2 * rest * share * this.x1__1 + share * share * this.x_1, rest * rest * from.y_1 + 2 * rest * share * this.y1__1 + share * share * this.y_1);
      } else {
        if (this instanceof Cubic) {
          var destruct = listOf_0([rest * rest * rest, 3 * rest * rest * share, 3 * rest * share * share, share * share * share]);
          var a = destruct.get_c1px32_k$(0);
          var b = destruct.get_c1px32_k$(1);
          var c = destruct.get_c1px32_k$(2);
          var d = destruct.get_c1px32_k$(3);
          tmp = new Point(a * from.x_1 + b * this.x1__1 + c * this.x2__1 + d * this.x_1, a * from.y_1 + b * this.y1__1 + c * this.y2__1 + d * this.y_1);
        } else {
          if (this instanceof Arc) {
            var it = (this.start_1 + share * this.sweep_1) * 3.141592653589793 / 180;
            var tmp$ret$8 = Math.cos(it);
            var tmp_0 = this.x_1 + this.radiusX_1 * tmp$ret$8;
            var tmp$ret$9 = Math.sin(it);
            tmp = new Point(tmp_0, this.y_1 + this.radiusY_1 * tmp$ret$9);
          } else {
            if (equals(this, Close_instance)) {
              tmp = from;
            } else {
              noWhenBranchMatchedException();
            }
          }
        }
      }
    }
  }
  return tmp;
}
function get_reach() {
  var tmp;
  if (this instanceof Move) {
    tmp = new Box(this.x_1, this.y_1, this.x_1, this.y_1);
  } else {
    if (this instanceof Line) {
      tmp = new Box(this.x_1, this.y_1, this.x_1, this.y_1);
    } else {
      if (this instanceof Quad) {
        var tmp0 = this.x_1;
        var b = this.x1__1;
        var tmp_0 = Math.min(tmp0, b);
        var tmp0_0 = this.y_1;
        var b_0 = this.y1__1;
        var tmp_1 = Math.min(tmp0_0, b_0);
        var tmp0_1 = this.x_1;
        var b_1 = this.x1__1;
        var tmp_2 = Math.max(tmp0_1, b_1);
        var tmp0_2 = this.y_1;
        var b_2 = this.y1__1;
        var tmp$ret$3 = Math.max(tmp0_2, b_2);
        tmp = new Box(tmp_0, tmp_1, tmp_2, tmp$ret$3);
      } else {
        if (this instanceof Cubic) {
          var tmp0_3 = this.x_1;
          var tmp2 = this.x1__1;
          var c = this.x2__1;
          var tmp_3 = Math.min(tmp0_3, tmp2, c);
          var tmp0_4 = this.y_1;
          var tmp2_0 = this.y1__1;
          var c_0 = this.y2__1;
          var tmp_4 = Math.min(tmp0_4, tmp2_0, c_0);
          var tmp0_5 = this.x_1;
          var tmp2_1 = this.x1__1;
          var c_1 = this.x2__1;
          var tmp_5 = Math.max(tmp0_5, tmp2_1, c_1);
          var tmp0_6 = this.y_1;
          var tmp2_2 = this.y1__1;
          var c_2 = this.y2__1;
          var tmp$ret$7 = Math.max(tmp0_6, tmp2_2, c_2);
          tmp = new Box(tmp_3, tmp_4, tmp_5, tmp$ret$7);
        } else {
          if (this instanceof Arc) {
            tmp = new Box(this.x_1 - this.radiusX_1, this.y_1 - this.radiusY_1, this.x_1 + this.radiusX_1, this.y_1 + this.radiusY_1);
          } else {
            if (equals(this, Close_instance)) {
              tmp = null;
            } else {
              noWhenBranchMatchedException();
            }
          }
        }
      }
    }
  }
  return tmp;
}
class Move {
  constructor(x, y) {
    this.x_1 = x;
    this.y_1 = y;
  }
  toString() {
    return 'Move(x=' + this.x_1 + ', y=' + this.y_1 + ')';
  }
  hashCode() {
    var result = getNumberHashCode(this.x_1);
    result = imul_0(result, 31) + getNumberHashCode(this.y_1) | 0;
    return result;
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof Move))
      return false;
    if (!equals(this.x_1, other.x_1))
      return false;
    if (!equals(this.y_1, other.y_1))
      return false;
    return true;
  }
}
class Line {
  constructor(x, y) {
    this.x_1 = x;
    this.y_1 = y;
  }
  toString() {
    return 'Line(x=' + this.x_1 + ', y=' + this.y_1 + ')';
  }
  hashCode() {
    var result = getNumberHashCode(this.x_1);
    result = imul_0(result, 31) + getNumberHashCode(this.y_1) | 0;
    return result;
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof Line))
      return false;
    if (!equals(this.x_1, other.x_1))
      return false;
    if (!equals(this.y_1, other.y_1))
      return false;
    return true;
  }
}
class Quad {
  constructor(x1, y1, x, y) {
    this.x1__1 = x1;
    this.y1__1 = y1;
    this.x_1 = x;
    this.y_1 = y;
  }
  toString() {
    return 'Quad(x1=' + this.x1__1 + ', y1=' + this.y1__1 + ', x=' + this.x_1 + ', y=' + this.y_1 + ')';
  }
  hashCode() {
    var result = getNumberHashCode(this.x1__1);
    result = imul_0(result, 31) + getNumberHashCode(this.y1__1) | 0;
    result = imul_0(result, 31) + getNumberHashCode(this.x_1) | 0;
    result = imul_0(result, 31) + getNumberHashCode(this.y_1) | 0;
    return result;
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof Quad))
      return false;
    if (!equals(this.x1__1, other.x1__1))
      return false;
    if (!equals(this.y1__1, other.y1__1))
      return false;
    if (!equals(this.x_1, other.x_1))
      return false;
    if (!equals(this.y_1, other.y_1))
      return false;
    return true;
  }
}
class Cubic {
  constructor(x1, y1, x2, y2, x, y) {
    this.x1__1 = x1;
    this.y1__1 = y1;
    this.x2__1 = x2;
    this.y2__1 = y2;
    this.x_1 = x;
    this.y_1 = y;
  }
  toString() {
    return 'Cubic(x1=' + this.x1__1 + ', y1=' + this.y1__1 + ', x2=' + this.x2__1 + ', y2=' + this.y2__1 + ', x=' + this.x_1 + ', y=' + this.y_1 + ')';
  }
  hashCode() {
    var result = getNumberHashCode(this.x1__1);
    result = imul_0(result, 31) + getNumberHashCode(this.y1__1) | 0;
    result = imul_0(result, 31) + getNumberHashCode(this.x2__1) | 0;
    result = imul_0(result, 31) + getNumberHashCode(this.y2__1) | 0;
    result = imul_0(result, 31) + getNumberHashCode(this.x_1) | 0;
    result = imul_0(result, 31) + getNumberHashCode(this.y_1) | 0;
    return result;
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof Cubic))
      return false;
    if (!equals(this.x1__1, other.x1__1))
      return false;
    if (!equals(this.y1__1, other.y1__1))
      return false;
    if (!equals(this.x2__1, other.x2__1))
      return false;
    if (!equals(this.y2__1, other.y2__1))
      return false;
    if (!equals(this.x_1, other.x_1))
      return false;
    if (!equals(this.y_1, other.y_1))
      return false;
    return true;
  }
}
class Arc {
  constructor(x, y, radiusX, radiusY, start, sweep) {
    this.x_1 = x;
    this.y_1 = y;
    this.radiusX_1 = radiusX;
    this.radiusY_1 = radiusY;
    this.start_1 = start;
    this.sweep_1 = sweep;
  }
  copy_82jydn_k$(x, y, radiusX, radiusY, start, sweep) {
    return new Arc(x, y, radiusX, radiusY, start, sweep);
  }
  copy$default_k8m9ra_k$(x, y, radiusX, radiusY, start, sweep, $super) {
    x = x === VOID ? this.x_1 : x;
    y = y === VOID ? this.y_1 : y;
    radiusX = radiusX === VOID ? this.radiusX_1 : radiusX;
    radiusY = radiusY === VOID ? this.radiusY_1 : radiusY;
    start = start === VOID ? this.start_1 : start;
    sweep = sweep === VOID ? this.sweep_1 : sweep;
    return $super === VOID ? this.copy_82jydn_k$(x, y, radiusX, radiusY, start, sweep) : $super.copy_82jydn_k$.call(this, x, y, radiusX, radiusY, start, sweep);
  }
  toString() {
    return 'Arc(x=' + this.x_1 + ', y=' + this.y_1 + ', radiusX=' + this.radiusX_1 + ', radiusY=' + this.radiusY_1 + ', start=' + this.start_1 + ', sweep=' + this.sweep_1 + ')';
  }
  hashCode() {
    var result = getNumberHashCode(this.x_1);
    result = imul_0(result, 31) + getNumberHashCode(this.y_1) | 0;
    result = imul_0(result, 31) + getNumberHashCode(this.radiusX_1) | 0;
    result = imul_0(result, 31) + getNumberHashCode(this.radiusY_1) | 0;
    result = imul_0(result, 31) + getNumberHashCode(this.start_1) | 0;
    result = imul_0(result, 31) + getNumberHashCode(this.sweep_1) | 0;
    return result;
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof Arc))
      return false;
    if (!equals(this.x_1, other.x_1))
      return false;
    if (!equals(this.y_1, other.y_1))
      return false;
    if (!equals(this.radiusX_1, other.radiusX_1))
      return false;
    if (!equals(this.radiusY_1, other.radiusY_1))
      return false;
    if (!equals(this.start_1, other.start_1))
      return false;
    if (!equals(this.sweep_1, other.sweep_1))
      return false;
    return true;
  }
}
class Close {
  toString() {
    return 'Close';
  }
  hashCode() {
    return -546364415;
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof Close))
      return false;
    return true;
  }
}
class Face_0 extends Enum {
  constructor(name, ordinal, live) {
    super(name, ordinal);
    this.live_1 = live;
  }
}
class Font {
  constructor(size, weight, face, isCondensed, isItalic, hasMonospacedDigits, tracking, designSize) {
    isCondensed = isCondensed === VOID ? false : isCondensed;
    isItalic = isItalic === VOID ? false : isItalic;
    hasMonospacedDigits = hasMonospacedDigits === VOID ? false : hasMonospacedDigits;
    tracking = tracking === VOID ? 0.0 : tracking;
    designSize = designSize === VOID ? size : designSize;
    this.size_1 = size;
    this.weight_1 = weight;
    this.face_1 = face;
    this.isCondensed_1 = isCondensed;
    this.isItalic_1 = isItalic;
    this.hasMonospacedDigits_1 = hasMonospacedDigits;
    this.tracking_1 = tracking;
    this.designSize_1 = designSize;
  }
  copy_7q6kvl_k$(size, weight, face, isCondensed, isItalic, hasMonospacedDigits, tracking, designSize) {
    return new Font(size, weight, face, isCondensed, isItalic, hasMonospacedDigits, tracking, designSize);
  }
  copy$default_z9rxmo_k$(size, weight, face, isCondensed, isItalic, hasMonospacedDigits, tracking, designSize, $super) {
    size = size === VOID ? this.size_1 : size;
    weight = weight === VOID ? this.weight_1 : weight;
    face = face === VOID ? this.face_1 : face;
    isCondensed = isCondensed === VOID ? this.isCondensed_1 : isCondensed;
    isItalic = isItalic === VOID ? this.isItalic_1 : isItalic;
    hasMonospacedDigits = hasMonospacedDigits === VOID ? this.hasMonospacedDigits_1 : hasMonospacedDigits;
    tracking = tracking === VOID ? this.tracking_1 : tracking;
    designSize = designSize === VOID ? this.designSize_1 : designSize;
    return $super === VOID ? this.copy_7q6kvl_k$(size, weight, face, isCondensed, isItalic, hasMonospacedDigits, tracking, designSize) : $super.copy_7q6kvl_k$.call(this, size, weight, face, isCondensed, isItalic, hasMonospacedDigits, tracking, designSize);
  }
  toString() {
    return 'Font(size=' + this.size_1 + ', weight=' + this.weight_1 + ', face=' + this.face_1.toString() + ', isCondensed=' + this.isCondensed_1 + ', isItalic=' + this.isItalic_1 + ', hasMonospacedDigits=' + this.hasMonospacedDigits_1 + ', tracking=' + this.tracking_1 + ', designSize=' + this.designSize_1 + ')';
  }
  hashCode() {
    var result = getNumberHashCode(this.size_1);
    result = imul_0(result, 31) + this.weight_1 | 0;
    result = imul_0(result, 31) + this.face_1.hashCode() | 0;
    result = imul_0(result, 31) + getBooleanHashCode(this.isCondensed_1) | 0;
    result = imul_0(result, 31) + getBooleanHashCode(this.isItalic_1) | 0;
    result = imul_0(result, 31) + getBooleanHashCode(this.hasMonospacedDigits_1) | 0;
    result = imul_0(result, 31) + getNumberHashCode(this.tracking_1) | 0;
    result = imul_0(result, 31) + getNumberHashCode(this.designSize_1) | 0;
    return result;
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof Font))
      return false;
    if (!equals(this.size_1, other.size_1))
      return false;
    if (!(this.weight_1 === other.weight_1))
      return false;
    if (!this.face_1.equals(other.face_1))
      return false;
    if (!(this.isCondensed_1 === other.isCondensed_1))
      return false;
    if (!(this.isItalic_1 === other.isItalic_1))
      return false;
    if (!(this.hasMonospacedDigits_1 === other.hasMonospacedDigits_1))
      return false;
    if (!equals(this.tracking_1, other.tracking_1))
      return false;
    if (!equals(this.designSize_1, other.designSize_1))
      return false;
    return true;
  }
}
class Transform {
  constructor(by) {
    this.by_1 = by;
  }
  toString() {
    return 'Transform(by=' + this.by_1.toString() + ')';
  }
  hashCode() {
    return this.by_1.hashCode();
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof Transform))
      return false;
    if (!this.by_1.equals(other.by_1))
      return false;
    return true;
  }
}
class Clip {
  constructor(outline) {
    this.outline_1 = outline;
  }
  toString() {
    return 'Clip(outline=' + toString_1(this.outline_1) + ')';
  }
  hashCode() {
    return hashCode_0(this.outline_1);
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof Clip))
      return false;
    if (!equals(this.outline_1, other.outline_1))
      return false;
    return true;
  }
}
class Fade {
  constructor(alpha) {
    this.alpha_1 = alpha;
  }
  toString() {
    return 'Fade(alpha=' + this.alpha_1 + ')';
  }
  hashCode() {
    return getNumberHashCode(this.alpha_1);
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof Fade))
      return false;
    if (!equals(this.alpha_1, other.alpha_1))
      return false;
    return true;
  }
}
class Shadow {
  constructor(color, radius, x, y) {
    this.color_1 = color;
    this.radius_1 = radius;
    this.x_1 = x;
    this.y_1 = y;
  }
  toString() {
    return 'Shadow(color=' + this.color_1 + ', radius=' + this.radius_1 + ', x=' + this.x_1 + ', y=' + this.y_1 + ')';
  }
  hashCode() {
    var result = this.color_1;
    result = imul_0(result, 31) + getNumberHashCode(this.radius_1) | 0;
    result = imul_0(result, 31) + getNumberHashCode(this.x_1) | 0;
    result = imul_0(result, 31) + getNumberHashCode(this.y_1) | 0;
    return result;
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof Shadow))
      return false;
    if (!(this.color_1 === other.color_1))
      return false;
    if (!equals(this.radius_1, other.radius_1))
      return false;
    if (!equals(this.x_1, other.x_1))
      return false;
    if (!equals(this.y_1, other.y_1))
      return false;
    return true;
  }
}
class Blur {
  constructor(radius) {
    this.radius_1 = radius;
  }
  toString() {
    return 'Blur(radius=' + this.radius_1 + ')';
  }
  hashCode() {
    return getNumberHashCode(this.radius_1);
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof Blur))
      return false;
    if (!equals(this.radius_1, other.radius_1))
      return false;
    return true;
  }
}
class Shape {
  constructor(outline, fill, stroke) {
    stroke = stroke === VOID ? null : stroke;
    this.outline_1 = outline;
    this.fill_1 = fill;
    this.stroke_1 = stroke;
  }
  toString() {
    return 'Shape(outline=' + toString_1(this.outline_1) + ', fill=' + toString_1(this.fill_1) + ', stroke=' + toString_0(this.stroke_1) + ')';
  }
  hashCode() {
    var result = hashCode_0(this.outline_1);
    result = imul_0(result, 31) + hashCode_0(this.fill_1) | 0;
    result = imul_0(result, 31) + (this.stroke_1 == null ? 0 : this.stroke_1.hashCode()) | 0;
    return result;
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof Shape))
      return false;
    if (!equals(this.outline_1, other.outline_1))
      return false;
    if (!equals(this.fill_1, other.fill_1))
      return false;
    if (!equals(this.stroke_1, other.stroke_1))
      return false;
    return true;
  }
}
class Text {
  constructor(text, x, baseline, font, fill, isStruck, isUnderlined) {
    isStruck = isStruck === VOID ? false : isStruck;
    isUnderlined = isUnderlined === VOID ? false : isUnderlined;
    this.text_1 = text;
    this.x_1 = x;
    this.baseline_1 = baseline;
    this.font_1 = font;
    this.fill_1 = fill;
    this.isStruck_1 = isStruck;
    this.isUnderlined_1 = isUnderlined;
  }
  toString() {
    return 'Text';
  }
  hashCode() {
    var result = getStringHashCode(this.text_1);
    result = imul_0(result, 31) + getNumberHashCode(this.x_1) | 0;
    result = imul_0(result, 31) + getNumberHashCode(this.baseline_1) | 0;
    result = imul_0(result, 31) + this.font_1.hashCode() | 0;
    result = imul_0(result, 31) + hashCode_0(this.fill_1) | 0;
    result = imul_0(result, 31) + getBooleanHashCode(this.isStruck_1) | 0;
    result = imul_0(result, 31) + getBooleanHashCode(this.isUnderlined_1) | 0;
    return result;
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof Text))
      return false;
    if (!(this.text_1 === other.text_1))
      return false;
    if (!equals(this.x_1, other.x_1))
      return false;
    if (!equals(this.baseline_1, other.baseline_1))
      return false;
    if (!this.font_1.equals(other.font_1))
      return false;
    if (!equals(this.fill_1, other.fill_1))
      return false;
    if (!(this.isStruck_1 === other.isStruck_1))
      return false;
    if (!(this.isUnderlined_1 === other.isUnderlined_1))
      return false;
    return true;
  }
}
class Icon {
  constructor(name, box, fill, isBold) {
    this.name_1 = name;
    this.box_1 = box;
    this.fill_1 = fill;
    this.isBold_1 = isBold;
  }
  toString() {
    return 'Icon(name=' + this.name_1 + ', box=' + this.box_1.toString() + ', fill=' + toString_1(this.fill_1) + ', isBold=' + this.isBold_1 + ')';
  }
  hashCode() {
    var result = this.name_1 == null ? 0 : getStringHashCode(this.name_1);
    result = imul_0(result, 31) + this.box_1.hashCode() | 0;
    result = imul_0(result, 31) + hashCode_0(this.fill_1) | 0;
    result = imul_0(result, 31) + getBooleanHashCode(this.isBold_1) | 0;
    return result;
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof Icon))
      return false;
    if (!(this.name_1 == other.name_1))
      return false;
    if (!this.box_1.equals(other.box_1))
      return false;
    if (!equals(this.fill_1, other.fill_1))
      return false;
    if (!(this.isBold_1 === other.isBold_1))
      return false;
    return true;
  }
}
class Image {
  constructor(url, box) {
    this.url_1 = url;
    this.box_1 = box;
  }
  toString() {
    return 'Image';
  }
  hashCode() {
    var result = getStringHashCode(this.url_1);
    result = imul_0(result, 31) + this.box_1.hashCode() | 0;
    return result;
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof Image))
      return false;
    if (!(this.url_1 === other.url_1))
      return false;
    if (!this.box_1.equals(other.box_1))
      return false;
    return true;
  }
}
class Painting {
  constructor(ops, width, height, box, isInRow) {
    isInRow = isInRow === VOID ? false : isInRow;
    this.ops_1 = ops;
    this.width_1 = width;
    this.height_1 = height;
    this.box_1 = box;
    this.isInRow_1 = isInRow;
  }
  toString() {
    return 'Painting';
  }
  copy_i9sm80_k$(ops, width, height, box, isInRow) {
    return new Painting(ops, width, height, box, isInRow);
  }
  copy$default_9gh4ij_k$(ops, width, height, box, isInRow, $super) {
    ops = ops === VOID ? this.ops_1 : ops;
    width = width === VOID ? this.width_1 : width;
    height = height === VOID ? this.height_1 : height;
    box = box === VOID ? this.box_1 : box;
    isInRow = isInRow === VOID ? this.isInRow_1 : isInRow;
    return $super === VOID ? this.copy_i9sm80_k$(ops, width, height, box, isInRow) : $super.copy_i9sm80_k$.call(this, ops, width, height, box, isInRow);
  }
  hashCode() {
    var result = getStringHashCode(this.ops_1);
    result = imul_0(result, 31) + getNumberHashCode(this.width_1) | 0;
    result = imul_0(result, 31) + getNumberHashCode(this.height_1) | 0;
    result = imul_0(result, 31) + this.box_1.hashCode() | 0;
    result = imul_0(result, 31) + getBooleanHashCode(this.isInRow_1) | 0;
    return result;
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof Painting))
      return false;
    if (!(this.ops_1 === other.ops_1))
      return false;
    if (!equals(this.width_1, other.width_1))
      return false;
    if (!equals(this.height_1, other.height_1))
      return false;
    if (!this.box_1.equals(other.box_1))
      return false;
    if (!(this.isInRow_1 === other.isInRow_1))
      return false;
    return true;
  }
}
class Layer {
  constructor(effect, parts, reach) {
    this.effect_1 = effect;
    this.parts_1 = parts;
    this.reach_1 = reach;
  }
  toString() {
    return 'Layer(effect=' + toString_1(this.effect_1) + ', parts=' + toString_1(this.parts_1) + ', reach=' + this.reach_1.toString() + ')';
  }
  hashCode() {
    var result = hashCode_0(this.effect_1);
    result = imul_0(result, 31) + hashCode_0(this.parts_1) | 0;
    result = imul_0(result, 31) + this.reach_1.hashCode() | 0;
    return result;
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof Layer))
      return false;
    if (!equals(this.effect_1, other.effect_1))
      return false;
    if (!equals(this.parts_1, other.parts_1))
      return false;
    if (!this.reach_1.equals(other.reach_1))
      return false;
    return true;
  }
}
class Said {
  constructor(box, words, isText, uncut) {
    uncut = uncut === VOID ? words : uncut;
    this.box_1 = box;
    this.words_1 = words;
    this.isText_1 = isText;
    this.uncut_1 = uncut;
  }
}
class RowPass {
  constructor(id, items, pass) {
    this.id_1 = id;
    this.items_1 = items;
    this.pass_1 = pass;
  }
}
class ScrollingRows {
  constructor(box, clip, spacing, top, bottom, rows, dropped, more, isHidden) {
    this.box_1 = box;
    this.clip_1 = clip;
    this.spacing_1 = spacing;
    this.top_1 = top;
    this.bottom_1 = bottom;
    this.rows_1 = rows;
    this.dropped_1 = dropped;
    this.more_1 = more;
    this.isHidden_1 = isHidden;
  }
}
class Repair {
  constructor(was, now, ground, control) {
    this.was_1 = was;
    this.now_1 = now;
    this.ground_1 = ground;
    this.control_1 = control;
  }
}
class Ground {
  constructor(place, edge, fill, alpha, clips, isPicture) {
    isPicture = isPicture === VOID ? false : isPicture;
    this.place_1 = place;
    this.edge_1 = edge;
    this.fill_1 = fill;
    this.alpha_1 = alpha;
    this.clips_1 = clips;
    this.isPicture_1 = isPicture;
    this.openFade_1 = this.alpha_1;
  }
  colorsAt_qeo4eo_k$(points, inFade) {
    var tmp0_safe_receiver = this.fill_1;
    var tmp;
    if (tmp0_safe_receiver == null) {
      tmp = null;
    } else {
      var destination = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
      var _iterator__ex2g4s = points.iterator_jk1svi_k$();
      while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
        var element = _iterator__ex2g4s.next_20eer_k$();
        var tmp0_safe_receiver_0 = colorAt(tmp0_safe_receiver, this.edge_1.back_1.map_bruy38_k$(element));
        if (tmp0_safe_receiver_0 == null)
          null;
        else {
          destination.add_utx5q5_k$(tmp0_safe_receiver_0);
        }
      }
      var this_0 = distinct(destination);
      var tmp_0;
      if (this_0.isEmpty_y1axqb_k$()) {
        var tmp0 = tmp0_safe_receiver.get_colors_c05661_k$();
        var tmp2_map_this = Companion_getInstance_25();
        var destination_0 = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(tmp0, 10));
        var _iterator__ex2g4s_0 = tmp0.iterator_jk1svi_k$();
        while (_iterator__ex2g4s_0.hasNext_bitz1p_k$()) {
          var item = _iterator__ex2g4s_0.next_20eer_k$();
          var tmp$ret$13 = tmp2_map_this.ofArgb_tr0i8b_k$(item);
          destination_0.add_utx5q5_k$(tmp$ret$13);
        }
        tmp_0 = destination_0;
      } else {
        tmp_0 = this_0;
      }
      var this_1 = tmp_0;
      var destination_1 = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(this_1, 10));
      var _iterator__ex2g4s_1 = this_1.iterator_jk1svi_k$();
      while (_iterator__ex2g4s_1.hasNext_bitz1p_k$()) {
        var item_0 = _iterator__ex2g4s_1.next_20eer_k$();
        var tmp$ret$16 = item_0.faded_i2m1pa_k$(inFade ? this.alpha_1 / this.openFade_1 : this.alpha_1);
        destination_1.add_utx5q5_k$(tmp$ret$16);
      }
      tmp = destination_1;
    }
    return tmp;
  }
  colorsAt$default_i02wro_k$(points, inFade, $super) {
    inFade = inFade === VOID ? false : inFade;
    return $super === VOID ? this.colorsAt_qeo4eo_k$(points, inFade) : $super.colorsAt_qeo4eo_k$.call(this, points, inFade);
  }
}
class Mark {
  constructor(place, over, halo, isStretched, shape) {
    halo = halo === VOID ? 0.0 : halo;
    isStretched = isStretched === VOID ? false : isStretched;
    shape = shape === VOID ? null : shape;
    this.place_1 = place;
    this.over_1 = over;
    this.halo_1 = halo;
    this.isStretched_1 = isStretched;
    this.shape_1 = shape;
  }
}
class Edge {
  constructor(outline, back, halfLine) {
    halfLine = halfLine === VOID ? null : halfLine;
    this.outline_1 = outline;
    this.back_1 = back;
    this.halfLine_1 = halfLine;
  }
}
class Sign {
  constructor(op, among, place) {
    this.op_1 = op;
    this.among_1 = among;
    this.place_1 = place;
  }
}
class DrawPass {
  constructor(scheme, bounds, widgetCorner, budget, behind, controlFills, foot, zoom, growthBudget, isContrastRaised) {
    behind = behind === VOID ? new Backdrop(null) : behind;
    controlFills = controlFills === VOID ? new ControlFills() : controlFills;
    foot = foot === VOID ? bounds.bottom_1 : foot;
    zoom = zoom === VOID ? 1.0 : zoom;
    growthBudget = growthBudget === VOID ? null : growthBudget;
    isContrastRaised = isContrastRaised === VOID ? false : isContrastRaised;
    this.scheme_1 = scheme;
    this.bounds_1 = bounds;
    this.widgetCorner_1 = widgetCorner;
    this.budget_1 = budget;
    this.behind_1 = behind;
    this.controlFills_1 = controlFills;
    this.foot_1 = foot;
    this.zoom_1 = zoom;
    this.growthBudget_1 = growthBudget;
    this.isContrastRaised_1 = isContrastRaised;
    var tmp = this;
    tmp.ops_1 = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
    var tmp_0 = this;
    tmp_0.taps_1 = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
    this.showing_1 = HashMap.new_kotlin_collections_HashMap_2a5kxx_k$();
    this.fadedWith_1 = HashMap.new_kotlin_collections_HashMap_2a5kxx_k$();
    this.taken_1 = HashMap.new_kotlin_collections_HashMap_2a5kxx_k$();
    var tmp_1 = this;
    tmp_1.marked_1 = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
    var tmp_2 = this;
    tmp_2.grounds_1 = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
    var tmp_3 = this;
    tmp_3.repairs_1 = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
    this.unfilled_1 = null;
    this.isInControl_1 = false;
    this.isInDisabledControl_1 = false;
    var tmp_4 = this;
    tmp_4.hiddenTimers_1 = LinkedHashSet.new_kotlin_collections_LinkedHashSet_ahyf7j_k$();
    this.timersBefore_1 = 0;
    var tmp_5 = this;
    tmp_5.timers_1 = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
    var tmp_6 = this;
    tmp_6.timerLines_1 = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
    var tmp_7 = this;
    tmp_7.notes_1 = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
    var tmp_8 = this;
    tmp_8.cuts_1 = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
    this.shown_1 = HashMap.new_kotlin_collections_HashMap_2a5kxx_k$();
    var tmp_9 = this;
    tmp_9.said_1 = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
    this.list_1 = null;
    this.notice_1 = null;
    this.offer_1 = null;
    this.redrawAt_1 = null;
    var tmp_10 = this;
    var tmp0_safe_receiver = this.behind_1.grounds_1;
    var tmp1_elvis_lhs = tmp0_safe_receiver == null ? null : first(tmp0_safe_receiver);
    tmp_10.groundColor_1 = tmp1_elvis_lhs == null ? Companion_getInstance_25().Black_1 : tmp1_elvis_lhs;
    var tmp_11 = this;
    var $this$run = grown(this.bounds_1, -6.0);
    var tmp_12 = new Point(get_centerX($this$run), get_centerY($this$run));
    var tmp_13 = new Point(get_centerX($this$run), $this$run.top_1);
    var tmp_14 = get_centerX($this$run);
    var tmp0 = $this$run.bottom_1 - 0.0 * this.zoom_1;
    var b = this.foot_1 - 6.0;
    var tmp$ret$13 = Math.min(tmp0, b);
    tmp_11.middleAndEdges_1 = listOf_0([tmp_12, tmp_13, new Point(tmp_14, tmp$ret$13), new Point($this$run.left_1, get_centerY($this$run)), new Point($this$run.right_1, get_centerY($this$run))]);
    this.matrix_1 = new Affine();
    this.visible_1 = this.bounds_1;
    var tmp_15 = this;
    tmp_15.clips_1 = emptyList();
    this.alpha_1 = 1.0;
    this.pale_1 = 1.0;
    this.isSoft_1 = false;
    this.blur_1 = 0.0;
    this.reach_1 = null;
    var tmp_16 = this;
    tmp_16.lines_1 = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
    this.hasStretched_1 = false;
    this.isNextStretched_1 = false;
    var tmp_17 = this;
    tmp_17.signs_1 = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
    var tmp_18 = this;
    tmp_18.paintings_1 = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
    var tmp_19 = this;
    tmp_19.ofPaintings_1 = LinkedHashSet.new_kotlin_collections_LinkedHashSet_ahyf7j_k$();
  }
  get_openTaps_uvpug3_k$() {
    var tmp0 = this.taps_1;
    var destination = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
    var _iterator__ex2g4s = tmp0.iterator_jk1svi_k$();
    while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
      var element = _iterator__ex2g4s.next_20eer_k$();
      var tmp0_safe_receiver = this.showing_1.get_wei43m_k$(element);
      var tmp;
      if (tmp0_safe_receiver == null) {
        tmp = null;
      } else {
        var count = 0;
        var inductionVariable = 0;
        var last = tmp0_safe_receiver.length;
        while (inductionVariable < last) {
          var element_0 = tmp0_safe_receiver[inductionVariable];
          inductionVariable = inductionVariable + 1 | 0;
          if (element_0 > 1 - 0.9) {
            count = count + 1 | 0;
          }
        }
        var tmp$ret$5 = count;
        tmp = imul_0(5, tmp$ret$5) <= 35;
      }
      if (!(tmp === true)) {
        destination.add_utx5q5_k$(element);
      }
    }
    return destination;
  }
  keepOpen_qo444m_k$(tap) {
    this.showing_1.remove_gppy8k_k$(tap);
    return Unit_instance;
  }
  get_marks_iv3db1_k$() {
    return this.marked_1.get_size_woubt6_k$();
  }
  showsSide_fa053j_k$(path, box) {
    var tmp0 = this.shown_1;
    var tmp0_0 = get_width(box);
    var b = get_height(box);
    var value = Math.min(tmp0_0, b, 48.0);
    tmp0.put_4fpzoq_k$(path, value);
    return Unit_instance;
  }
  get_noticeTop_v454jw_k$() {
    var tmp0_safe_receiver = this.notice_1;
    return tmp0_safe_receiver == null ? null : tmp0_safe_receiver.top_1;
  }
  get_scale_iyf28x_k$() {
    return this.matrix_1.get_scale_iyf28x_k$();
  }
  get_canScroll_8sk3ys_k$() {
    return !(this.widgetCorner_1 == null) && this.list_1 == null && !this.isInControl_1 && !this.isSoft_1 && this.alpha_1 === 1.0 && this.matrix_1.get_isUpright_4qejte_k$() && this.matrix_1.a_1 === this.matrix_1.d_1 && this.matrix_1.a_1 <= this.zoom_1;
  }
  onBitmap_k3t7w2_k$(box) {
    return this.matrix_1.map_f9vb5w_k$(box);
  }
  color_ika3yj_k$(spec) {
    return spec.resolved_vh8dcc_k$(this.scheme_1).get_argb_woj09h_k$();
  }
  fill_5juj8q_k$(paint, box, opacity) {
    var this_0 = paint.get_colors_c05661_k$();
    var destination = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(this_0, 10));
    var _iterator__ex2g4s = this_0.iterator_jk1svi_k$();
    while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
      var item = _iterator__ex2g4s.next_20eer_k$();
      var tmp$ret$2 = this.color_ika3yj_k$(item.faded_i2m1pa_k$(opacity));
      destination.add_utx5q5_k$(tmp$ret$2);
    }
    var colors = destination;
    if (colors.get_size_woubt6_k$() === 1)
      return new Solid(colors.get_c1px32_k$(0));
    var tmp;
    if (paint instanceof Plain) {
      tmp = new Solid(colors.get_c1px32_k$(0));
    } else {
      if (paint instanceof Mesh_0) {
        tmp = new Mesh(box, colors.get_size_woubt6_k$() === 9 ? 3 : 2, colors);
      } else {
        if (paint instanceof Gradient) {
          var kind = paint.kind_1;
          var tmp_0;
          if (kind instanceof Linear_0) {
            var tmp_1 = box.left_1 + kind.fromX_1;
            var tmp_2 = box.top_1 + kind.fromY_1;
            var tmp1_elvis_lhs = kind.toX_1;
            var tmp_3 = box.left_1 + (tmp1_elvis_lhs == null ? get_width(box) : tmp1_elvis_lhs);
            var tmp2_elvis_lhs = kind.toY_1;
            tmp_0 = new Linear(tmp_1, tmp_2, tmp_3, box.top_1 + (tmp2_elvis_lhs == null ? get_height(box) : tmp2_elvis_lhs), colors, paint.places_1);
          } else {
            if (kind instanceof Radial_0) {
              var tmp3_elvis_lhs = kind.x_1;
              var tmp_4 = box.left_1 + (tmp3_elvis_lhs == null ? get_width(box) / 2 : tmp3_elvis_lhs);
              var tmp4_elvis_lhs = kind.y_1;
              var tmp_5 = box.top_1 + (tmp4_elvis_lhs == null ? get_height(box) / 2 : tmp4_elvis_lhs);
              var tmp5_elvis_lhs = kind.radius_1;
              var tmp_6;
              if (tmp5_elvis_lhs == null) {
                var tmp0 = get_width(box);
                var b = get_height(box);
                tmp_6 = Math.min(tmp0, b) / 2;
              } else {
                tmp_6 = tmp5_elvis_lhs;
              }
              var a = tmp_6;
              var tmp$ret$4 = Math.max(a, 0.01);
              tmp_0 = new Radial(tmp_4, tmp_5, tmp$ret$4, colors, paint.places_1);
            } else {
              if (kind instanceof Sweep_0) {
                var tmp6_elvis_lhs = kind.x_1;
                var tmp_7 = box.left_1 + (tmp6_elvis_lhs == null ? get_width(box) / 2 : tmp6_elvis_lhs);
                var tmp7_elvis_lhs = kind.y_1;
                tmp_0 = new Sweep(tmp_7, box.top_1 + (tmp7_elvis_lhs == null ? get_height(box) / 2 : tmp7_elvis_lhs), colors, paint.places_1);
              } else {
                noWhenBranchMatchedException();
              }
            }
          }
          tmp = tmp_0;
        } else {
          noWhenBranchMatchedException();
        }
      }
    }
    return tmp;
  }
  fill$default_c2reza_k$(paint, box, opacity, $super) {
    opacity = opacity === VOID ? 1.0 : opacity;
    return $super === VOID ? this.fill_5juj8q_k$(paint, box, opacity) : $super.fill_5juj8q_k$.call(this, paint, box, opacity);
  }
  ink_9509m5_k$(paint, place, box, isSmallText, isForMarks) {
    var ratio = this.isInDisabledControl_1 || isForMarks ? 3.0 : this.isContrastRaised_1 ? 7.0 : isSmallText ? 4.5 : 3.0;
    var _destruct__k2r9zo = to(this.fill$default_c2reza_k$(paint, box), backdrops(this, place));
    var fill = _destruct__k2r9zo.component1_7eebsc_k$();
    var backdrops_0 = _destruct__k2r9zo.component2_7eebsb_k$();
    var tmp0_safe_receiver = stronger(this, fill, place, backdrops_0, ratio);
    var tmp;
    if (tmp0_safe_receiver == null) {
      tmp = null;
    } else {
      tmp = new Solid(tmp0_safe_receiver.get_argb_woj09h_k$());
    }
    var tmp1_elvis_lhs = tmp;
    var drawn = tmp1_elvis_lhs == null ? fill : tmp1_elvis_lhs;
    if (!(this.growthBudget_1 == null) && !isForMarks) {
      noteFaintPoints(this, drawn, place, backdrops_0, this.growthBudget_1);
    }
    return drawn;
  }
  ink$default_e0xa8i_k$(paint, place, box, isSmallText, isForMarks, $super) {
    isSmallText = isSmallText === VOID ? false : isSmallText;
    isForMarks = isForMarks === VOID ? false : isForMarks;
    return $super === VOID ? this.ink_9509m5_k$(paint, place, box, isSmallText, isForMarks) : $super.ink_9509m5_k$.call(this, paint, place, box, isSmallText, isForMarks);
  }
  noteNeighbor_a0kk8t_k$(path, ink, fill, sp) {
    var tmp;
    var tmp_0;
    var tmp_1;
    var tmp_2;
    var tmp0_safe_receiver = this.growthBudget_1;
    if (!((tmp0_safe_receiver == null ? null : tmp0_safe_receiver.spend_w6o5i_k$(this.lines_1.get_size_woubt6_k$() / 4 | 0)) === true)) {
      tmp_2 = true;
    } else {
      tmp_2 = !this.matrix_1.get_isUpright_4qejte_k$();
    }
    if (tmp_2) {
      tmp_1 = true;
    } else {
      tmp_1 = get_isEmpty(ink);
    }
    if (tmp_1) {
      tmp_0 = true;
    } else {
      tmp_0 = !this.shows$default_lhrml3_k$(ink);
    }
    if (tmp_0) {
      tmp = true;
    } else {
      tmp = !isStrong(this, max_0(get_alphas(fill)));
    }
    if (tmp)
      return Unit_instance;
    var line = this.onBitmap_k3t7w2_k$(ink);
    var tmp0 = this.lines_1;
    var tmp$ret$0;
    $l$block_0: {
      var tmp_3;
      if (isInterface(tmp0, Collection)) {
        tmp_3 = tmp0.isEmpty_y1axqb_k$();
      } else {
        tmp_3 = false;
      }
      if (tmp_3) {
        tmp$ret$0 = false;
        break $l$block_0;
      }
      var _iterator__ex2g4s = tmp0.iterator_jk1svi_k$();
      while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
        var element = _iterator__ex2g4s.next_20eer_k$();
        var other = element.component1_7eebsc_k$();
        var size = element.component2_7eebsb_k$();
        if (size === sp && noteNeighbor$isBeside(other, line)) {
          tmp$ret$0 = true;
          break $l$block_0;
        }
      }
      tmp$ret$0 = false;
    }
    if (tmp$ret$0) {
      var tmp0_0 = this.notes_1;
      var element_0 = 'the text at ' + toString_1(path) + ' touches another';
      tmp0_0.add_utx5q5_k$(element_0);
    }
    var tmp0_1 = this.lines_1;
    var element_1 = to(line, sp);
    tmp0_1.add_utx5q5_k$(element_1);
  }
  goingOnBelow_2h9pb4_k$(draw) {
    if (this.foot_1 >= this.bounds_1.bottom_1)
      return draw();
    var strip = this.bounds_1.copy$default_6ytg3d_k$(VOID, this.foot_1 - 0.5);
    var _destruct__k2r9zo = to(goingOnBelow$color(this, strip, strip.top_1), this.get_marks_iv3db1_k$());
    var before = _destruct__k2r9zo.component1_7eebsc_k$();
    var marksBefore = _destruct__k2r9zo.component2_7eebsb_k$();
    draw();
    var tmp0 = drop(this.marked_1, marksBefore);
    var tmp$ret$0;
    $l$block_0: {
      var tmp;
      if (isInterface(tmp0, Collection)) {
        tmp = tmp0.isEmpty_y1axqb_k$();
      } else {
        tmp = false;
      }
      if (tmp) {
        tmp$ret$0 = true;
        break $l$block_0;
      }
      var _iterator__ex2g4s = tmp0.iterator_jk1svi_k$();
      while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
        var element = _iterator__ex2g4s.next_20eer_k$();
        if (!(element.isStretched_1 || element.place_1.bottom_1 <= this.foot_1 + 0.1)) {
          tmp$ret$0 = false;
          break $l$block_0;
        }
      }
      tmp$ret$0 = true;
    }
    var isFree = tmp$ret$0;
    var tmp0_safe_receiver = goingOnBelow$color(this, strip, strip.top_1);
    var tmp_0;
    if (tmp0_safe_receiver == null) {
      tmp_0 = null;
    } else {
      var tmp_1;
      if (isFree && !tmp0_safe_receiver.equals(this.hasStretched_1 ? goingOnBelow$color(this, strip, get_centerY(strip)) : before) && !this.budget_1.get_isSpent_ziid8l_k$()) {
        tmp_1 = tmp0_safe_receiver;
      } else {
        tmp_1 = null;
      }
      tmp_0 = tmp_1;
    }
    var after = tmp_0;
    var tmp_2 = new Rounded(strip);
    var tmp2_elvis_lhs = after == null ? null : after.get_argb_woj09h_k$();
    var _destruct__k2r9zo_0 = to(tmp_2, new Solid(tmp2_elvis_lhs == null ? 0 : tmp2_elvis_lhs));
    var outline = _destruct__k2r9zo_0.component1_7eebsc_k$();
    var fill = _destruct__k2r9zo_0.component2_7eebsb_k$();
    if (this.hasStretched_1) {
      this.shape$default_g5u755_k$(outline, fill);
    } else {
      var tmp0_0 = this.ops_1;
      var element_0 = new Shape(outline, fill, null);
      tmp0_0.add_utx5q5_k$(element_0);
    }
  }
  toEdge_ntpsfs_k$(box) {
    var place = this.onBitmap_k3t7w2_k$(box);
    var spans = place.top_1 <= this.bounds_1.top_1 + 1 || (place.left_1 <= this.bounds_1.left_1 + 1 && place.right_1 >= this.bounds_1.right_1 - 1);
    var isCut = !this.matrix_1.get_isUpright_4qejte_k$() || this.visible_1.bottom_1 < this.bounds_1.bottom_1 - 1;
    var tmp;
    var tmp_0;
    if (this.foot_1 >= this.bounds_1.bottom_1 || !spans || isCut) {
      tmp_0 = true;
    } else {
      var x = place.bottom_1 - this.foot_1;
      tmp_0 = Math.abs(x) > 1;
    }
    if (tmp_0) {
      tmp = true;
    } else {
      tmp = get_height(place) < this.bounds_1.bottom_1 - this.foot_1;
    }
    if (tmp)
      return box;
    this.hasStretched_1 = true;
    this.isNextStretched_1 = true;
    return box.copy$default_6ytg3d_k$(VOID, VOID, VOID, box.bottom_1 + (this.bounds_1.bottom_1 - place.bottom_1) / this.matrix_1.d_1);
  }
  legible_vv76dq_k$(color, place) {
    return new Fixed(Companion_getInstance_25().ofArgb_tr0i8b_k$(this.ink$default_e0xa8i_k$(get_paint(color), place, place, VOID, true).get_colors_c05661_k$().get_c1px32_k$(0)));
  }
  markPaints_gbzwgu_k$(place) {
    var _destruct__k2r9zo = to(backdrops(this, place), HashMap.new_kotlin_collections_HashMap_2a5kxx_k$());
    var backdrops_0 = _destruct__k2r9zo.component1_7eebsc_k$();
    var known = _destruct__k2r9zo.component2_7eebsb_k$();
    return DrawPass$markPaints$lambda(known, this, place, backdrops_0);
  }
  plate_3d04rf_k$(outline, fill) {
    var this_0 = this.unfilled_1;
    this.unfilled_1 = null;
    var control = this_0;
    var tmp0 = fill.get_colors_c05661_k$();
    var tmp2_map_this = Companion_getInstance_25();
    var destination = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(tmp0, 10));
    var _iterator__ex2g4s = tmp0.iterator_jk1svi_k$();
    while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
      var item = _iterator__ex2g4s.next_20eer_k$();
      var tmp$ret$4 = tmp2_map_this.ofArgb_tr0i8b_k$(item);
      destination.add_utx5q5_k$(tmp$ret$4);
    }
    var tmp0_safe_receiver = firstOrNull(destination);
    var tmp;
    if (tmp0_safe_receiver == null) {
      tmp = null;
    } else {
      var tmp_0;
      var tmp$ret$9;
      $l$block_0: {
        var tmp_1;
        if (isInterface(destination, Collection)) {
          tmp_1 = destination.isEmpty_y1axqb_k$();
        } else {
          tmp_1 = false;
        }
        if (tmp_1) {
          tmp$ret$9 = true;
          break $l$block_0;
        }
        var _iterator__ex2g4s_0 = destination.iterator_jk1svi_k$();
        while (_iterator__ex2g4s_0.hasNext_bitz1p_k$()) {
          var element = _iterator__ex2g4s_0.next_20eer_k$();
          var tmp0_0 = element.distanceTo_v7rnre_k$(tmp0_safe_receiver);
          var x = element.alpha_1 - tmp0_safe_receiver.alpha_1;
          var b = Math.abs(x);
          if (!(Math.max(tmp0_0, b) < 0.02)) {
            tmp$ret$9 = false;
            break $l$block_0;
          }
        }
        tmp$ret$9 = true;
      }
      if (tmp$ret$9) {
        tmp_0 = tmp0_safe_receiver;
      } else {
        tmp_0 = null;
      }
      tmp = tmp_0;
    }
    var tmp0_safe_receiver_0 = tmp;
    var tmp_2;
    if (tmp0_safe_receiver_0 == null) {
      tmp_2 = null;
    } else {
      var tmp_3;
      if (tmp0_safe_receiver_0.alpha_1 > 0.02 && !(control == null)) {
        tmp_3 = tmp0_safe_receiver_0;
      } else {
        tmp_3 = null;
      }
      tmp_2 = tmp_3;
    }
    var own = tmp_2;
    var tmp_4;
    if (own == null) {
      tmp_4 = null;
    } else {
      var tmp0_safe_receiver_1 = backdrop(this, this.onBitmap_k3t7w2_k$(outline.get_bounds_bj99ku_k$())).grounds_1;
      tmp_4 = tmp0_safe_receiver_1 == null ? null : singleOrNull(tmp0_safe_receiver_1);
    }
    var ground = tmp_4;
    var tmp_5;
    if (ground == null) {
      tmp_5 = null;
    } else {
      var tmp_6 = own.faded_i2m1pa_k$(this.alpha_1 / this.pale_1);
      var tmp$ret$19 = control == null ? '' : control;
      tmp_5 = this.controlFills_1.inPlaceOf_kv9jcv_k$(tmp_6, tmp$ret$19, ground);
    }
    var tmp3_safe_receiver = tmp_5;
    var tmp_7;
    if (tmp3_safe_receiver == null) {
      tmp_7 = null;
    } else {
      var tmp_8;
      if (isStrong(this)) {
        tmp_8 = tmp3_safe_receiver;
      } else {
        tmp_8 = null;
      }
      tmp_7 = tmp_8;
    }
    var stronger = tmp_7;
    if (!(stronger == null)) {
      var tmp0_1 = this.repairs_1;
      var element_0 = new Repair(own.over_rxx5dy_k$(ground).get_argb_woj09h_k$(), stronger.get_argb_woj09h_k$(), ground.get_argb_woj09h_k$(), control);
      tmp0_1.add_utx5q5_k$(element_0);
    }
    var tmp_9;
    if (stronger == null) {
      tmp_9 = null;
    } else {
      tmp_9 = new Solid(ground.mixedWith_wpk6sf_k$(stronger, this.pale_1 / this.alpha_1).get_argb_woj09h_k$());
    }
    var tmp5_elvis_lhs = tmp_9;
    this.shape$default_g5u755_k$(outline, tmp5_elvis_lhs == null ? fill : tmp5_elvis_lhs);
  }
  outline_bz33gr_k$(kind, box) {
    var it = radii(this, kind, box);
    var tmp = max_0(it);
    var tmp_0;
    if (min_0(it) < max_0(it)) {
      tmp_0 = it;
    } else {
      tmp_0 = null;
    }
    var tmp$ret$2 = tmp_0;
    return new Rounded(box, tmp, tmp$ret$2);
  }
  shape_ruiwh7_k$(outline, fill, stroke) {
    var tmp;
    var tmp_0;
    if (stroke == null) {
      tmp_0 = true;
    } else {
      var tmp_1;
      if (stroke.width_1 > 0) {
        var tmp0_safe_receiver = stroke.trim_1;
        var tmp_2;
        if (tmp0_safe_receiver == null) {
          tmp_2 = null;
        } else {
          tmp_2 = tmp0_safe_receiver.to_1 > tmp0_safe_receiver.from_1;
        }
        tmp_1 = !(tmp_2 === false);
      } else {
        tmp_1 = false;
      }
      tmp_0 = tmp_1;
    }
    if (tmp_0) {
      var tmp1_safe_receiver = outline instanceof Drawn ? outline : null;
      var tmp2_safe_receiver = tmp1_safe_receiver == null ? null : tmp1_safe_receiver.segments_1;
      var tmp_3;
      if (tmp2_safe_receiver == null) {
        tmp_3 = null;
      } else {
        var tmp$ret$2;
        $l$block_0: {
          var tmp_4;
          if (isInterface(tmp2_safe_receiver, Collection)) {
            tmp_4 = tmp2_safe_receiver.isEmpty_y1axqb_k$();
          } else {
            tmp_4 = false;
          }
          if (tmp_4) {
            tmp$ret$2 = true;
            break $l$block_0;
          }
          var _iterator__ex2g4s = tmp2_safe_receiver.iterator_jk1svi_k$();
          while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
            var element = _iterator__ex2g4s.next_20eer_k$();
            var tmp_5;
            if (element instanceof Move) {
              tmp_5 = true;
            } else {
              tmp_5 = equals(element, Close_instance);
            }
            if (!tmp_5) {
              tmp$ret$2 = false;
              break $l$block_0;
            }
          }
          tmp$ret$2 = true;
        }
        tmp_3 = tmp$ret$2;
      }
      tmp = !(tmp_3 === true);
    } else {
      tmp = false;
    }
    var isDrawn = tmp;
    if (!isDrawn)
      return Unit_instance;
    var marks = this.get_marks_iv3db1_k$();
    var tmp_6 = this.matrix_1.get_inverse_xofmfb_k$();
    var tmp4_safe_receiver = stroke == null ? null : stroke.width_1;
    var edge = new Edge(outline, tmp_6, tmp4_safe_receiver == null ? null : tmp4_safe_receiver / 2);
    var tmp_7 = new Shape(outline, fill, stroke);
    var tmp_8 = outline.get_bounds_bj99ku_k$();
    var tmp6_elvis_lhs = stroke == null ? null : stroke.width_1;
    var tmp_9 = grown(tmp_8, 2 * (tmp6_elvis_lhs == null ? 0.0 : tmp6_elvis_lhs));
    var tmp_10 = outline.get_bounds_bj99ku_k$();
    var tmp7_elvis_lhs = edge.halfLine_1;
    add_0(this, tmp_7, tmp_9, grown(tmp_10, tmp7_elvis_lhs == null ? 0.0 : tmp7_elvis_lhs));
    if (this.marked_1.get_size_woubt6_k$() > marks) {
      var this_0 = outline.inked_stbj9c_k$(stroke);
      this.budget_1.spend_w6o5i_k$(imul_0(9, outline.get_cost_wok8ba_k$()));
      var area = this_0;
      var tmp_11;
      if (area * this.get_scale_iyf28x_k$() * this.get_scale_iyf28x_k$() >= 4.0) {
        var tmp9_elvis_lhs = stroke == null ? null : stroke.width_1;
        var tmp_12;
        if (tmp9_elvis_lhs == null) {
          var tmp0 = get_width(outline.get_bounds_bj99ku_k$());
          var b = get_height(outline.get_bounds_bj99ku_k$());
          tmp_12 = area / Math.max(tmp0, b);
        } else {
          tmp_12 = tmp9_elvis_lhs;
        }
        tmp_11 = tmp_12 * this.get_scale_iyf28x_k$() >= 0.3;
      } else {
        tmp_11 = false;
      }
      var isSeen = tmp_11;
      var tmp10_safe_receiver = fill instanceof Radial ? fill : null;
      var tmp_13;
      if (tmp10_safe_receiver == null) {
        tmp_13 = null;
      } else {
        var tmp_14;
        var tmp_15 = 2 * tmp10_safe_receiver.radius_1;
        var tmp0_0 = tmp10_safe_receiver.colors_1;
        var tmp$ret$9;
        $l$block_1: {
          var iterator = tmp0_0.listIterator_70e65o_k$(tmp0_0.get_size_woubt6_k$());
          while (iterator.hasPrevious_qh0629_k$()) {
            if (!(iterator.previous_l2dfd5_k$() === last(tmp10_safe_receiver.colors_1))) {
              tmp$ret$9 = iterator.nextIndex_jshxun_k$();
              break $l$block_1;
            }
          }
          tmp$ret$9 = -1;
        }
        if (tmp_15 * tmp10_safe_receiver.places_1.get_c1px32_k$(tmp$ret$9 + 1 | 0) * this.get_scale_iyf28x_k$() < 4.0) {
          tmp_14 = tmp10_safe_receiver;
        } else {
          tmp_14 = null;
        }
        tmp_13 = tmp_14;
      }
      var tmp11_safe_receiver = tmp_13;
      var tmp_16;
      if (tmp11_safe_receiver == null) {
        tmp_16 = null;
      } else {
        tmp_16 = new Solid(last(tmp11_safe_receiver.colors_1));
      }
      var tmp12_elvis_lhs = tmp_16;
      var seen = tmp12_elvis_lhs == null ? fill : tmp12_elvis_lhs;
      if (isSeen && isStrong(this, max_0(get_alphas(seen)))) {
        last(this.marked_1).shape_1 = new Ground(last(this.marked_1).place_1, edge, seen, this.alpha_1 / this.pale_1, this.clips_1);
      } else
        this.marked_1.removeAt_6niowx_k$(marks);
    }
    var tmp14_safe_receiver = stroke == null ? null : stroke.trim_1;
    var tmp_17;
    if (tmp14_safe_receiver == null) {
      tmp_17 = null;
    } else {
      tmp_17 = tmp14_safe_receiver.to_1 - tmp14_safe_receiver.from_1 >= 0.5;
    }
    painted(this, edge, fill, VOID, !(tmp_17 === false));
  }
  shape$default_g5u755_k$(outline, fill, stroke, $super) {
    stroke = stroke === VOID ? null : stroke;
    var tmp;
    if ($super === VOID) {
      this.shape_ruiwh7_k$(outline, fill, stroke);
      tmp = Unit_instance;
    } else {
      tmp = $super.shape_ruiwh7_k$.call(this, outline, fill, stroke);
    }
    return tmp;
  }
  shape_jf5kho_k$(outline, color, stroke) {
    return this.shape_ruiwh7_k$(outline, new Solid(this.color_ika3yj_k$(color)), stroke);
  }
  shape$default_tljjya_k$(outline, color, stroke, $super) {
    stroke = stroke === VOID ? null : stroke;
    var tmp;
    if ($super === VOID) {
      this.shape_jf5kho_k$(outline, color, stroke);
      tmp = Unit_instance;
    } else {
      tmp = $super.shape_jf5kho_k$.call(this, outline, color, stroke);
    }
    return tmp;
  }
  strokeInside_lf9b5k_k$(kind, box, fill, stroke) {
    var tmp0 = stroke.width_1;
    var tmp2 = get_width(box) / 2;
    var c = get_height(box) / 2;
    var half = Math.min(tmp0, tmp2, c) / 2;
    var outer = this.outline_bz33gr_k$(kind, box);
    var tmp = grown(box, -half);
    var a = outer.radius_1 - half;
    var tmp_0 = Math.max(a, 0.0);
    var tmp0_safe_receiver = outer.corners_1;
    var tmp_1;
    if (tmp0_safe_receiver == null) {
      tmp_1 = null;
    } else {
      var destination = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(tmp0_safe_receiver, 10));
      var _iterator__ex2g4s = tmp0_safe_receiver.iterator_jk1svi_k$();
      while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
        var item = _iterator__ex2g4s.next_20eer_k$();
        var a_0 = item - half;
        var tmp$ret$4 = Math.max(a_0, 0.0);
        destination.add_utx5q5_k$(tmp$ret$4);
      }
      tmp_1 = destination;
    }
    this.shape_ruiwh7_k$(new Rounded(tmp, tmp_0, tmp_1), fill, stroke.copy$default_1vfnbi_k$(2 * half));
  }
  text_1rx96y_k$(op, box) {
    var tmp;
    if (op.font_1.size_1 * this.get_scale_iyf28x_k$() > 1000.0) {
      tmp = true;
    } else {
      var tmp_0 = op.text_1.length;
      var a = op.font_1.size_1 * this.get_scale_iyf28x_k$();
      var tmp$ret$0 = Math.max(a, 16.0);
      tmp = !this.budget_1.spend_w6o5i_k$(numberToInt(tmp_0 * tmp$ret$0 / 64));
    }
    if (tmp)
      return Unit_instance;
    add_0(this, op, grown(box, op.font_1.size_1 / 2), box, new Box(0.0, 0.0, op.font_1.size_1, op.font_1.size_1));
    var tmp_1 = new Edge(new Rounded(box), this.matrix_1.get_inverse_xofmfb_k$());
    var tmp_2;
    var count = 0;
    var indexedObject = op.text_1;
    var inductionVariable = 0;
    while (inductionVariable < charSequenceLength(indexedObject)) {
      var element = charSequenceGet(indexedObject, inductionVariable);
      inductionVariable = inductionVariable + 1 | 0;
      if ((_Char___init__impl__6a9atx(9600) <= element ? element <= _Char___init__impl__6a9atx(11263) : false) || isSurrogate(element)) {
        count = count + 1 | 0;
      }
    }
    var tmp$ret$1 = count;
    var tmp_3 = imul_0(2, tmp$ret$1);
    var count_0 = 0;
    var indexedObject_0 = op.text_1;
    var inductionVariable_0 = 0;
    while (inductionVariable_0 < charSequenceLength(indexedObject_0)) {
      var element_0 = charSequenceGet(indexedObject_0, inductionVariable_0);
      inductionVariable_0 = inductionVariable_0 + 1 | 0;
      if (isInk(element_0)) {
        count_0 = count_0 + 1 | 0;
      }
    }
    if (tmp_3 >= count_0) {
      tmp_2 = Infinity;
    } else {
      tmp_2 = op.font_1.size_1 * this.get_scale_iyf28x_k$();
    }
    painted(this, tmp_1, op.fill_1, tmp_2);
  }
  sign_hqia7m_k$(op) {
    var this_0 = this.onBitmap_k3t7w2_k$(op.box_1);
    var tmp;
    if (liesIn(this_0, this.visible_1) && this.budget_1.spend_w6o5i_k$(cost(this, this_0))) {
      tmp = this_0;
    } else {
      tmp = null;
    }
    var tmp0_elvis_lhs = tmp;
    var tmp_0;
    if (tmp0_elvis_lhs == null) {
      return Unit_instance;
    } else {
      tmp_0 = tmp0_elvis_lhs;
    }
    var place = tmp_0;
    this.ops_1.add_utx5q5_k$(op);
    var tmp0 = this.signs_1;
    var element = new Sign(op, this.ops_1, place);
    tmp0.add_utx5q5_k$(element);
  }
  icon_xb9sz2_k$(op) {
    add_0(this, op, op.box_1, VOID, op.box_1);
    painted(this, new Edge(new Rounded(op.box_1), this.matrix_1.get_inverse_xofmfb_k$()), op.fill_1, get_width(op.box_1) * this.get_scale_iyf28x_k$() * 0.8);
  }
  image_a1fcmz_k$(url, box, empty, isEmptyKnown) {
    var plain = new Solid(this.color_ika3yj_k$(empty));
    add_0(this, url == null ? new Shape(new Rounded(box), plain) : new Image(url, box), box, VOID, box);
    var tmp = new Edge(new Rounded(box), this.matrix_1.get_inverse_xofmfb_k$());
    var tmp_0;
    if (url == null && isEmptyKnown) {
      tmp_0 = plain;
    } else {
      tmp_0 = null;
    }
    var tmp$ret$0 = tmp_0;
    painted(this, tmp, tmp$ret$0, VOID, VOID, true);
  }
  painting_ibim6c_k$(op) {
    var before = this.get_marks_iv3db1_k$();
    add_0(this, op.copy$default_9gh4ij_k$(VOID, VOID, VOID, VOID, this.widgetCorner_1 == null), op.box_1, VOID, op.box_1);
    painted(this, new Edge(new Rounded(op.box_1), this.matrix_1.get_inverse_xofmfb_k$()), null, VOID, VOID, true);
    if (this.get_marks_iv3db1_k$() === before)
      return Unit_instance;
    var tmp0 = this.paintings_1;
    var element = grown(within(this.onBitmap_k3t7w2_k$(op.box_1), this.visible_1), 1.0);
    tmp0.add_utx5q5_k$(element);
    var tmp0_0 = this.ofPaintings_1;
    var element_0 = last(this.marked_1);
    tmp0_0.add_utx5q5_k$(element_0);
  }
  liesOnPainting_oojd8p_k$(area) {
    var tmp0 = this.paintings_1;
    var tmp2_any_this = area.box_1;
    var tmp$ret$0;
    $l$block_0: {
      var tmp;
      if (isInterface(tmp0, Collection)) {
        tmp = tmp0.isEmpty_y1axqb_k$();
      } else {
        tmp = false;
      }
      if (tmp) {
        tmp$ret$0 = false;
        break $l$block_0;
      }
      var _iterator__ex2g4s = tmp0.iterator_jk1svi_k$();
      while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
        var element = _iterator__ex2g4s.next_20eer_k$();
        if (liesIn(tmp2_any_this, element)) {
          tmp$ret$0 = true;
          break $l$block_0;
        }
      }
      tmp$ret$0 = false;
    }
    return tmp$ret$0;
  }
  transformed_21mzru_k$(by, draw) {
    var before = this.matrix_1;
    this.matrix_1 = this.matrix_1.times_v5a0fh_k$(by);
    var containsArg = this.get_scale_iyf28x_k$();
    if (0.001 <= containsArg ? containsArg <= 1000.0 : false) {
      layer(this, draw, VOID, VOID, DrawPass$transformed$lambda(by));
    }
    this.matrix_1 = before;
  }
  clipped_ycr04n_k$(outline, draw) {
    var before = to(this.visible_1, this.clips_1);
    this.visible_1 = within(this.visible_1, this.onBitmap_k3t7w2_k$(outline.get_bounds_bj99ku_k$()));
    this.clips_1 = plus(this.clips_1, new Edge(outline, this.matrix_1.get_inverse_xofmfb_k$()));
    var tmp = DrawPass$clipped$lambda(this);
    layer(this, draw, tmp, VOID, DrawPass$clipped$lambda_0(outline));
    this.visible_1 = before.first_1;
    this.clips_1 = before.second_1;
  }
  faded_gj7ers_k$(by, draw) {
    var before = this.alpha_1;
    this.alpha_1 = this.alpha_1 * by;
    layer(this, draw, VOID, VOID, DrawPass$faded$lambda(by));
    this.alpha_1 = before;
    if (!this.budget_1.spend_w6o5i_k$((this.fadedWith_1.get_size_woubt6_k$() + this.grounds_1.get_size_woubt6_k$() | 0) / 4 | 0))
      return Unit_instance;
    var _iterator__ex2g4s = this.fadedWith_1.get_entries_p20ztl_k$().iterator_jk1svi_k$();
    while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
      var entry = _iterator__ex2g4s.next_20eer_k$();
      var tmp0 = entry.get_value_j01efc_k$();
      var b = this.alpha_1 / this.pale_1;
      var tmp$ret$1 = Math.max(tmp0, b);
      entry.setValue_9cjski_k$(tmp$ret$1);
    }
    var _iterator__ex2g4s_0 = this.grounds_1.iterator_jk1svi_k$();
    while (_iterator__ex2g4s_0.hasNext_bitz1p_k$()) {
      var ground = _iterator__ex2g4s_0.next_20eer_k$();
      var tmp = ground;
      var tmp0_0 = ground.openFade_1;
      var b_0 = this.alpha_1;
      tmp.openFade_1 = Math.max(tmp0_0, b_0);
    }
  }
  paled_jkolt2_k$(by, draw) {
    return this.faded_gj7ers_k$(by, DrawPass$paled$lambda(this, by, draw));
  }
  shadowed_jkz5yp_k$(color, radius, x, y, draw) {
    var effect = new Shadow(this.color_ika3yj_k$(color), radius * this.get_scale_iyf28x_k$(), this.matrix_1.a_1 * x + this.matrix_1.c_1 * y, this.matrix_1.b_1 * x + this.matrix_1.d_1 * y);
    soft(this, effect, draw, DrawPass$shadowed$lambda(effect));
  }
  blurred_14flsm_k$(radius, draw) {
    var before = this.blur_1;
    this.blur_1 = this.blur_1 + radius * this.get_scale_iyf28x_k$();
    var tmp = new Blur(radius * this.get_scale_iyf28x_k$());
    soft(this, tmp, draw, DrawPass$blurred$lambda(radius, this));
    this.blur_1 = before;
  }
  shows_vkzl9r_k$(box, throughClips) {
    return this.alpha_1 > 0 && !this.budget_1.get_isSpent_ziid8l_k$() && !get_isEmpty(within(this.onBitmap_k3t7w2_k$(box), throughClips ? this.bounds_1 : this.visible_1));
  }
  shows$default_lhrml3_k$(box, throughClips, $super) {
    throughClips = throughClips === VOID ? false : throughClips;
    return $super === VOID ? this.shows_vkzl9r_k$(box, throughClips) : $super.shows_vkzl9r_k$.call(this, box, throughClips);
  }
  isPastEdge_k42aef_k$(box) {
    return !liesIn(this.onBitmap_k3t7w2_k$(box), grown(this.bounds_1, 2.0));
  }
  judgeEdge_uwx8x6_k$(what, box) {
    if (this.isPastEdge_k42aef_k$(box)) {
      var tmp0 = this.cuts_1;
      var element = new LayoutCut(what + ' reaches past the edge of the widget');
      tmp0.add_utx5q5_k$(element);
    }
  }
  judgeRoom_qpk27s_k$(what, box) {
    var tmp0 = this.notes_1;
    var element = what + ' has too little room';
    tmp0.add_utx5q5_k$(element);
    if (this.shows$default_lhrml3_k$(grown(box, 1.0))) {
      var tmp0_0 = this.cuts_1;
      var element_0 = new LayoutCut(what + ' has too little room. Show less in this size, or make the parts smaller');
      tmp0_0.add_utx5q5_k$(element_0);
    }
  }
  unjudged_xuingy_k$(draw) {
    var _destruct__k2r9zo = to(this.cuts_1.get_size_woubt6_k$(), toSet_0(this.shown_1.get_keys_wop4xp_k$()));
    var before = _destruct__k2r9zo.component1_7eebsc_k$();
    var known = _destruct__k2r9zo.component2_7eebsb_k$();
    draw();
    this.cuts_1.subList_xle3r2_k$(before, this.cuts_1.get_size_woubt6_k$()).clear_j9egeb_k$();
    this.shown_1.get_keys_wop4xp_k$().retainAll_b9lrv6_k$(known);
  }
  say_fi9yg8_k$(box, words, isText, line, uncut) {
    if (isBlank(words) || !this.shows$default_lhrml3_k$(box) || !isStrong(this))
      return Unit_instance;
    var whole = this.onBitmap_k3t7w2_k$(box);
    var seen = within(whole, this.visible_1);
    var blur = this.isInControl_1 ? 0.0 : this.blur_1;
    var tmp;
    if (isText) {
      var tmp_0;
      if (line * this.get_scale_iyf28x_k$() < 3 * blur) {
        tmp_0 = true;
      } else {
        var tmp_1 = get_width(seen);
        var b = get_width(whole) / 2;
        tmp_0 = tmp_1 < Math.min(4.0, b);
      }
      tmp = tmp_0;
    } else {
      tmp = false;
    }
    if (tmp)
      return Unit_instance;
    var tmp_2;
    if (isText) {
      var tmp0 = get_height(seen);
      var b_0 = line * this.get_scale_iyf28x_k$();
      tmp_2 = Math.min(tmp0, b_0);
    } else {
      var tmp0_0 = get_width(seen);
      var b_1 = get_height(seen);
      tmp_2 = Math.max(tmp0_0, b_1);
    }
    var size = tmp_2;
    if (size >= Math.max(4.0, blur)) {
      var tmp0_1 = this.said_1;
      var element = new Said(seen, bounded(words, 500), isText, uncut);
      tmp0_1.add_utx5q5_k$(element);
    }
  }
  say$default_spnk3r_k$(box, words, isText, line, uncut, $super) {
    line = line === VOID ? get_height(box) : line;
    uncut = uncut === VOID ? words : uncut;
    var tmp;
    if ($super === VOID) {
      this.say_fi9yg8_k$(box, words, isText, line, uncut);
      tmp = Unit_instance;
    } else {
      tmp = $super.say_fi9yg8_k$.call(this, box, words, isText, line, uncut);
    }
    return tmp;
  }
  heard_yr84c2_k$(draw) {
    var before = this.said_1;
    var tmp = this;
    tmp.said_1 = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
    draw();
    var this_0 = this.said_1;
    this.said_1 = before;
    return this_0;
  }
  sayInstead_dcdzp_k$(box, words, draw) {
    var tmp0 = this.heard_yr84c2_k$(draw);
    var destination = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
    var _iterator__ex2g4s = tmp0.iterator_jk1svi_k$();
    while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
      var element = _iterator__ex2g4s.next_20eer_k$();
      if (element.isText_1 && this.isInControl_1) {
        destination.add_utx5q5_k$(element);
      }
    }
    var drawn = destination;
    this.say$default_spnk3r_k$(box, words, false);
    var this_0 = this.said_1;
    addAll(this_0, drawn);
  }
  inControl_sr6fvp_k$(name, isDisabled, draw) {
    var before = to(this.isInControl_1, this.isInDisabledControl_1);
    this.isInControl_1 = true;
    this.isInDisabledControl_1 = this.isInDisabledControl_1 || isDisabled;
    this.unfilled_1 = name;
    var this_0 = this.heard_yr84c2_k$(draw);
    this.isInControl_1 = before.first_1;
    this.isInDisabledControl_1 = before.second_1;
    this.unfilled_1 = null;
    return this_0;
  }
  area_hn2p7p_k$(box, outline, label, target, path) {
    var whole = this.onBitmap_k3t7w2_k$(box);
    if (!liesIn(whole, grown(this.bounds_1, 1.0))) {
      var tmp0 = this.notes_1;
      var element = 'a control reaches past the edge at ' + toString_1(path);
      tmp0.add_utx5q5_k$(element);
    }
    var seen = within(whole, this.visible_1);
    var tmp;
    if (!this.shows$default_lhrml3_k$(box) || this.alpha_1 < 0.1) {
      tmp = true;
    } else {
      var tmp0_0 = get_width(seen);
      var b = get_height(seen);
      var tmp_0 = Math.min(tmp0_0, b);
      var b_0 = this.blur_1;
      tmp = tmp_0 < Math.max(4.0, b_0);
    }
    if (tmp)
      return null;
    var back = this.matrix_1.get_inverse_xofmfb_k$();
    var this_0 = new TapArea(seen, min_0(radii(this, outline, box)) * this.get_scale_iyf28x_k$(), label, target, path);
    var tmp_1;
    var tmp0_1 = samples(seen);
    var tmp$ret$5;
    $l$block_0: {
      var tmp_2;
      if (isInterface(tmp0_1, Collection)) {
        tmp_2 = tmp0_1.isEmpty_y1axqb_k$();
      } else {
        tmp_2 = false;
      }
      if (tmp_2) {
        tmp$ret$5 = false;
        break $l$block_0;
      }
      var _iterator__ex2g4s = tmp0_1.iterator_jk1svi_k$();
      while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
        var element_0 = _iterator__ex2g4s.next_20eer_k$();
        if (holds(box, back.map_bruy38_k$(element_0)) && isShown(this, element_0)) {
          tmp$ret$5 = true;
          break $l$block_0;
        }
      }
      tmp$ret$5 = false;
    }
    if (tmp$ret$5) {
      tmp_1 = this_0;
    } else {
      tmp_1 = null;
    }
    return tmp_1;
  }
  tap_wlzl6m_k$(area, marks, index, words, isNamed) {
    var isPainted = isNamed && this.liesOnPainting_oojd8p_k$(area);
    var tmp;
    if (!isPainted) {
      var tmp0 = this.marked_1.subList_xle3r2_k$(marks, this.marked_1.get_size_woubt6_k$());
      var tmp$ret$0;
      $l$block_0: {
        var tmp_0;
        if (isInterface(tmp0, Collection)) {
          tmp_0 = tmp0.isEmpty_y1axqb_k$();
        } else {
          tmp_0 = false;
        }
        if (tmp_0) {
          tmp$ret$0 = true;
          break $l$block_0;
        }
        var _iterator__ex2g4s = tmp0.iterator_jk1svi_k$();
        while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
          var element = _iterator__ex2g4s.next_20eer_k$();
          if (this.budget_1.get_isSpent_ziid8l_k$() || showsIn(this, element, area.box_1, this.marked_1.get_c1px32_k$(marks).over_1)) {
            tmp$ret$0 = false;
            break $l$block_0;
          }
        }
        tmp$ret$0 = true;
      }
      tmp = tmp$ret$0;
    } else {
      tmp = false;
    }
    if (tmp)
      return Unit_instance;
    var tmp0_0 = this.timerLines_1;
    var destination = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
    var index_0 = 0;
    var _iterator__ex2g4s_0 = tmp0_0.iterator_jk1svi_k$();
    while (_iterator__ex2g4s_0.hasNext_bitz1p_k$()) {
      var item = _iterator__ex2g4s_0.next_20eer_k$();
      var _unary__edvuaz = index_0;
      index_0 = _unary__edvuaz + 1 | 0;
      var at = checkIndexOverflow(_unary__edvuaz);
      if (!this.hiddenTimers_1.contains_aljjnj_k$(at)) {
        destination.add_utx5q5_k$(item);
      }
    }
    var tmp$ret$7;
    $l$block_3: {
      var tmp_1;
      if (isInterface(destination, Collection)) {
        tmp_1 = destination.isEmpty_y1axqb_k$();
      } else {
        tmp_1 = false;
      }
      if (tmp_1) {
        tmp$ret$7 = false;
        break $l$block_3;
      }
      var _iterator__ex2g4s_1 = destination.iterator_jk1svi_k$();
      while (_iterator__ex2g4s_1.hasNext_bitz1p_k$()) {
        var element_0 = _iterator__ex2g4s_1.next_20eer_k$();
        var line = element_0.component1_7eebsc_k$();
        var size = element_0.component2_7eebsb_k$();
        var after = element_0.component3_7eebsa_k$();
        var tmp_2;
        var tmp_3;
        if (!(after == null) && after <= marks) {
          var tmp0_1 = get_width(area.box_1);
          var b = get_height(area.box_1);
          tmp_3 = Math.min(tmp0_1, b) <= size;
        } else {
          tmp_3 = false;
        }
        if (tmp_3) {
          var tmp0_2 = grid(area.box_1);
          var tmp$ret$10;
          $l$block_2: {
            var tmp_4;
            if (isInterface(tmp0_2, Collection)) {
              tmp_4 = tmp0_2.isEmpty_y1axqb_k$();
            } else {
              tmp_4 = false;
            }
            if (tmp_4) {
              tmp$ret$10 = 0;
              break $l$block_2;
            }
            var count = 0;
            var _iterator__ex2g4s_2 = tmp0_2.iterator_jk1svi_k$();
            while (_iterator__ex2g4s_2.hasNext_bitz1p_k$()) {
              var element_1 = _iterator__ex2g4s_2.next_20eer_k$();
              if (!holds(line, element_1)) {
                count = count + 1 | 0;
                checkCountOverflow(count);
              }
            }
            tmp$ret$10 = count;
          }
          tmp_2 = imul_0(5, tmp$ret$10) <= 35;
        } else {
          tmp_2 = false;
        }
        if (tmp_2) {
          tmp$ret$7 = true;
          break $l$block_3;
        }
      }
      tmp$ret$7 = false;
    }
    if (tmp$ret$7) {
      return Unit_instance;
    }
    var tmp0_3 = this.taps_1.subList_xle3r2_k$(0, index);
    var destination_0 = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
    var _iterator__ex2g4s_3 = tmp0_3.iterator_jk1svi_k$();
    while (_iterator__ex2g4s_3.hasNext_bitz1p_k$()) {
      var element_2 = _iterator__ex2g4s_3.next_20eer_k$();
      if (!get_isEmpty(within(element_2.box_1, area.box_1))) {
        destination_0.add_utx5q5_k$(element_2);
      }
    }
    var result = LinkedHashMap.new_kotlin_collections_LinkedHashMap_31p40q_k$(coerceAtLeast(mapCapacity(collectionSizeOrDefault(destination_0, 10)), 16));
    var _iterator__ex2g4s_4 = destination_0.iterator_jk1svi_k$();
    while (_iterator__ex2g4s_4.hasNext_bitz1p_k$()) {
      var element_3 = _iterator__ex2g4s_4.next_20eer_k$();
      var tmp0_elvis_lhs = this.taken_1.get_wei43m_k$(element_3);
      var tmp_5 = tmp0_elvis_lhs == null ? emptySet() : tmp0_elvis_lhs;
      var tmp0_4 = withIndex(grid(element_3.box_1));
      var destination_1 = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
      var _iterator__ex2g4s_5 = tmp0_4.iterator_jk1svi_k$();
      while (_iterator__ex2g4s_5.hasNext_bitz1p_k$()) {
        var element_4 = _iterator__ex2g4s_5.next_20eer_k$();
        var at_0 = element_4.component1_7eebsc_k$();
        var point = element_4.component2_7eebsb_k$();
        var tmp_6;
        if (holds(area.box_1, point)) {
          var tmp0_safe_receiver = this.showing_1.get_wei43m_k$(element_3);
          var tmp1_elvis_lhs = tmp0_safe_receiver == null ? null : tmp0_safe_receiver[at_0];
          tmp_6 = (tmp1_elvis_lhs == null ? 1.0 : tmp1_elvis_lhs) > 1 - 0.9;
        } else {
          tmp_6 = false;
        }
        if (tmp_6) {
          destination_1.add_utx5q5_k$(element_4);
        }
      }
      var destination_2 = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(destination_1, 10));
      var _iterator__ex2g4s_6 = destination_1.iterator_jk1svi_k$();
      while (_iterator__ex2g4s_6.hasNext_bitz1p_k$()) {
        var item_0 = _iterator__ex2g4s_6.next_20eer_k$();
        var tmp$ret$24 = item_0.index_1;
        destination_2.add_utx5q5_k$(tmp$ret$24);
      }
      var tmp$ret$17 = plus_1(tmp_5, destination_2);
      result.put_4fpzoq_k$(element_3, tmp$ret$17);
    }
    var takes = result;
    var tmp_7 = this.taps_1.subList_xle3r2_k$(index, this.taps_1.get_size_woubt6_k$());
    var hidesWords = removeAll(tmp_7, DrawPass$tap$lambda(words));
    var tmp0_5 = takes.get_values_ksazhn_k$();
    var tmp$ret$25;
    $l$block_5: {
      var tmp_8;
      if (isInterface(tmp0_5, Collection)) {
        tmp_8 = tmp0_5.isEmpty_y1axqb_k$();
      } else {
        tmp_8 = false;
      }
      if (tmp_8) {
        tmp$ret$25 = false;
        break $l$block_5;
      }
      var _iterator__ex2g4s_7 = tmp0_5.iterator_jk1svi_k$();
      while (_iterator__ex2g4s_7.hasNext_bitz1p_k$()) {
        var element_5 = _iterator__ex2g4s_7.next_20eer_k$();
        if (imul_0(3, element_5.get_size_woubt6_k$()) >= 35 || element_5.contains_aljjnj_k$(17)) {
          tmp$ret$25 = true;
          break $l$block_5;
        }
      }
      tmp$ret$25 = false;
    }
    var isOverAnother = tmp$ret$25;
    if (isOverAnother || hidesWords) {
      var tmp0_6 = this.cuts_1;
      var element_6 = new LayoutCut('a control lies over another control');
      tmp0_6.add_utx5q5_k$(element_6);
    }
    if (isOverAnother)
      return Unit_instance;
    this.taken_1.putAll_wgg6cj_k$(takes);
    var tmp0_7 = this.fadedWith_1;
    var value = this.alpha_1 / this.pale_1;
    tmp0_7.put_4fpzoq_k$(area, value);
    this.taps_1.add_dl6gt3_k$(index, area);
  }
  tap$default_m76c12_k$(area, marks, index, words, isNamed, $super) {
    index = index === VOID ? this.taps_1.get_size_woubt6_k$() : index;
    words = words === VOID ? emptyList() : words;
    isNamed = isNamed === VOID ? false : isNamed;
    var tmp;
    if ($super === VOID) {
      this.tap_wlzl6m_k$(area, marks, index, words, isNamed);
      tmp = Unit_instance;
    } else {
      tmp = $super.tap_wlzl6m_k$.call(this, area, marks, index, words, isNamed);
    }
    return tmp;
  }
  liveTimer_ayykcz_k$(box, line, font, fill, left, clock) {
    var tmp = Companion_getInstance_25();
    var tmp0_elvis_lhs = fill instanceof Solid ? fill : null;
    var tmp_0;
    if (tmp0_elvis_lhs == null) {
      return false;
    } else {
      tmp_0 = tmp0_elvis_lhs;
    }
    var color = tmp.ofArgb_tr0i8b_k$(tmp_0.color_1).faded_i2m1pa_k$(this.alpha_1).get_argb_woj09h_k$();
    var place = this.onBitmap_k3t7w2_k$(box);
    if (this.isSoft_1 || !this.matrix_1.get_isUpright_4qejte_k$() || this.matrix_1.a_1 < 0 || !this.shows$default_lhrml3_k$(box) || !liesIn(place, grown(this.visible_1, 1.0)) || (this.timersBefore_1 + this.timers_1.get_size_woubt6_k$() | 0) >= 12 || isAtOffer(this, with_0(place, this.onBitmap_k3t7w2_k$(line)), 0.2 * font.size_1 * this.get_scale_iyf28x_k$())) {
      return false;
    }
    var isSeen = (color >>> 24 | 0) >= 0.1 * this.pale_1 * 255 && !isFlat(this, new Box(0.0, 0.0, font.size_1, font.size_1));
    if (isSeen) {
      var tmp0 = this.marked_1;
      var element = new Mark(place, this.grounds_1.get_size_woubt6_k$());
      tmp0.add_utx5q5_k$(element);
    }
    painted(this, new Edge(new Rounded(line), this.matrix_1.get_inverse_xofmfb_k$()), fill, font.size_1 * this.get_scale_iyf28x_k$());
    var tmp0_0 = this.timerLines_1;
    var tmp_1 = this.onBitmap_k3t7w2_k$(line);
    var tmp_2 = font.size_1 * this.get_scale_iyf28x_k$();
    var this_0 = this.get_marks_iv3db1_k$();
    var tmp_3;
    if (isSeen) {
      tmp_3 = this_0;
    } else {
      tmp_3 = null;
    }
    var tmp$ret$1 = tmp_3;
    var element_0 = new Triple(tmp_1, tmp_2, tmp$ret$1);
    tmp0_0.add_utx5q5_k$(element_0);
    dropSignsAt(this, place);
    var tmp0_1 = this.timers_1;
    var element_1 = new LiveTimer(place, clock.baseEpochMillis_1, clock.countsDown_1, font.size_1 * this.get_scale_iyf28x_k$(), font.weight_1, font.face_1.live_1, get_entries_1().get_c1px32_k$(numberToInt(2 * left)), color, color, clock.pattern_1, clock.timeZone_1);
    tmp0_1.add_utx5q5_k$(element_1);
    return true;
  }
  redrawAt_474fje_k$(epochMillis) {
    var tmp = this;
    var tmp0_elvis_lhs = this.redrawAt_1;
    var b = tmp0_elvis_lhs == null ? epochMillis : tmp0_elvis_lhs;
    tmp.redrawAt_1 = compare(epochMillis, b) <= 0 ? epochMillis : b;
  }
  scroll_6snio2_k$(box, spacing, top, bottom, rows, dropped, more) {
    var this_0 = within(this.onBitmap_k3t7w2_k$(box), this.bounds_1);
    var tmp;
    if (!get_isEmpty(this_0)) {
      tmp = this_0;
    } else {
      tmp = null;
    }
    var tmp0_elvis_lhs = tmp;
    var tmp_0;
    if (tmp0_elvis_lhs == null) {
      return Unit_instance;
    } else {
      tmp_0 = tmp0_elvis_lhs;
    }
    var place = tmp_0;
    dropSignsAt(this, place);
    var _destruct__k2r9zo = to(backdrop(this, place), this.get_scale_iyf28x_k$());
    var ground = _destruct__k2r9zo.component1_7eebsc_k$();
    var by = _destruct__k2r9zo.component2_7eebsb_k$();
    var destination = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(rows, 10));
    var _iterator__ex2g4s = rows.iterator_jk1svi_k$();
    while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
      var item = _iterator__ex2g4s.next_20eer_k$();
      var id = item.component1_7eebsc_k$();
      var items = item.component2_7eebsb_k$();
      var part = item.component3_7eebsa_k$();
      var this_1 = new RowPass(id, items, scroll$row(this, box, by, ground, part));
      var tmp0 = this.notes_1;
      var elements = this_1.pass_1.notes_1;
      addAll(tmp0, elements);
      var tmp0_0 = this.cuts_1;
      var elements_0 = this_1.pass_1.cuts_1;
      addAll(tmp0_0, elements_0);
      var tmp0_1 = this.shown_1;
      var map = this_1.pass_1.shown_1;
      tmp0_1.putAll_wgg6cj_k$(map);
      var tmp0_2 = this.repairs_1;
      var elements_1 = this_1.pass_1.repairs_1;
      addAll(tmp0_2, elements_1);
      this.timersBefore_1 = this.timersBefore_1 + this_1.pass_1.timers_1.get_size_woubt6_k$() | 0;
      var tmp0_safe_receiver = this_1.pass_1.redrawAt_1;
      if (tmp0_safe_receiver == null)
        null;
      else {
        this.redrawAt_474fje_k$(tmp0_safe_receiver);
      }
      destination.add_utx5q5_k$(this_1);
    }
    var apart = destination;
    var tmp0_3 = this.clips_1;
    var destination_0 = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
    var _iterator__ex2g4s_0 = tmp0_3.iterator_jk1svi_k$();
    while (_iterator__ex2g4s_0.hasNext_bitz1p_k$()) {
      var element = _iterator__ex2g4s_0.next_20eer_k$();
      var tmp_1 = element.outline_1;
      var tmp0_safe_receiver_0 = tmp_1 instanceof Rounded ? tmp_1 : null;
      var tmp_2;
      if (tmp0_safe_receiver_0 == null) {
        tmp_2 = null;
      } else {
        var tmp_3;
        if (liesIn(this.bounds_1, grown(element.back_1.get_inverse_xofmfb_k$().map_f9vb5w_k$(tmp0_safe_receiver_0.bounds_1), 1.0))) {
          var tmp_4 = tmp0_safe_receiver_0.radius_1 * by;
          var tmp0_elvis_lhs_0 = this.widgetCorner_1;
          tmp_3 = tmp_4 <= (tmp0_elvis_lhs_0 == null ? 0.0 : tmp0_elvis_lhs_0) + 2.0;
        } else {
          tmp_3 = false;
        }
        tmp_2 = tmp_3;
      }
      if (!(tmp_2 === true)) {
        destination_0.add_utx5q5_k$(element);
      }
    }
    var own = destination_0;
    var first = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
    var second = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
    var _iterator__ex2g4s_1 = own.iterator_jk1svi_k$();
    while (_iterator__ex2g4s_1.hasNext_bitz1p_k$()) {
      var element_0 = _iterator__ex2g4s_1.next_20eer_k$();
      var tmp_5;
      var tmp_6;
      if (element_0 === last(own)) {
        var tmp_7 = element_0.outline_1;
        var tmp0_safe_receiver_1 = tmp_7 instanceof Rounded ? tmp_7 : null;
        tmp_6 = (tmp0_safe_receiver_1 == null ? null : tmp0_safe_receiver_1.corners_1) == null;
      } else {
        tmp_6 = false;
      }
      if (tmp_6) {
        var tmp_8 = element_0.outline_1;
        tmp_5 = tmp_8 instanceof Rounded;
      } else {
        tmp_5 = false;
      }
      if (tmp_5) {
        first.add_utx5q5_k$(element_0);
      } else {
        second.add_utx5q5_k$(element_0);
      }
    }
    var _destruct__k2r9zo_0 = new Pair(first, second);
    var kept = _destruct__k2r9zo_0.component1_7eebsc_k$();
    var others = _destruct__k2r9zo_0.component2_7eebsb_k$();
    var tmp1_safe_receiver = singleOrNull(kept);
    var tmp_9;
    if (tmp1_safe_receiver == null) {
      tmp_9 = null;
    } else {
      var tmp_10 = tmp1_safe_receiver.outline_1;
      tmp_9 = to(tmp_10 instanceof Rounded ? tmp_10 : THROW_CCE(), tmp1_safe_receiver.back_1.get_inverse_xofmfb_k$());
    }
    var tmp2_safe_receiver = tmp_9;
    var tmp_11;
    if (tmp2_safe_receiver == null) {
      tmp_11 = null;
    } else {
      var edge = tmp2_safe_receiver.component1_7eebsc_k$();
      var there = tmp2_safe_receiver.component2_7eebsb_k$();
      tmp_11 = new Rounded(within(there.map_f9vb5w_k$(edge.bounds_1), grown(this.bounds_1, edge.radius_1 * there.get_scale_iyf28x_k$())), edge.radius_1 * there.get_scale_iyf28x_k$());
    }
    var tmp3_elvis_lhs = tmp_11;
    var clip = tmp3_elvis_lhs == null ? new Rounded(this.bounds_1) : tmp3_elvis_lhs;
    var it = grown(place, -2.0);
    var inner = listOf_0([new Point(it.left_1, it.top_1), new Point(it.right_1, it.top_1), new Point(it.left_1, it.bottom_1), new Point(it.right_1, it.bottom_1)]);
    var tmp_12 = this;
    var tmp_13 = spacing * by;
    var tmp_14 = top * by;
    var tmp_15 = bottom * by;
    var tmp_16 = DrawPass$scroll$lambda(more, this, box, by, ground);
    var tmp_17;
    if (!liesIn(this.onBitmap_k3t7w2_k$(box), grown(this.visible_1, 2.0))) {
      tmp_17 = true;
    } else {
      var tmp$ret$26;
      $l$block_2: {
        var tmp_18;
        if (isInterface(others, Collection)) {
          tmp_18 = others.isEmpty_y1axqb_k$();
        } else {
          tmp_18 = false;
        }
        if (tmp_18) {
          tmp$ret$26 = true;
          break $l$block_2;
        }
        var _iterator__ex2g4s_2 = others.iterator_jk1svi_k$();
        while (_iterator__ex2g4s_2.hasNext_bitz1p_k$()) {
          var element_1 = _iterator__ex2g4s_2.next_20eer_k$();
          var tmp$ret$28;
          $l$block_1: {
            var tmp_19;
            if (isInterface(inner, Collection)) {
              tmp_19 = inner.isEmpty_y1axqb_k$();
            } else {
              tmp_19 = false;
            }
            if (tmp_19) {
              tmp$ret$28 = true;
              break $l$block_1;
            }
            var _iterator__ex2g4s_3 = inner.iterator_jk1svi_k$();
            while (_iterator__ex2g4s_3.hasNext_bitz1p_k$()) {
              var element_2 = _iterator__ex2g4s_3.next_20eer_k$();
              if (!holds_0(this, element_1, element_2)) {
                tmp$ret$28 = false;
                break $l$block_1;
              }
            }
            tmp$ret$28 = true;
          }
          if (!tmp$ret$28) {
            tmp$ret$26 = false;
            break $l$block_2;
          }
        }
        tmp$ret$26 = true;
      }
      tmp_17 = !tmp$ret$26;
    }
    tmp_12.list_1 = new ScrollingRows(place, clip, tmp_13, tmp_14, tmp_15, apart, dropped, tmp_16, tmp_17);
  }
}
class Viewport {
  constructor(rowsGrow, width, height) {
    width = width === VOID ? Infinity : width;
    height = height === VOID ? Infinity : height;
    this.rowsGrow_1 = rowsGrow;
    this.width_1 = width;
    this.height_1 = height;
  }
}
class Companion_19 {
  constructor() {
    this.MOST_PROVIDERS_1 = 8;
    this.TIGHTEST_1 = -0.15;
  }
}
class Inherited {
  constructor(roles, textGrowth, points, isRightToLeft, content, style, family, viewport) {
    content = content === VOID ? null : content;
    style = style === VOID ? new TextStyle() : style;
    family = family === VOID ? null : family;
    viewport = viewport === VOID ? null : viewport;
    this.roles_1 = roles;
    this.textGrowth_1 = textGrowth;
    this.points_1 = points;
    this.isRightToLeft_1 = isRightToLeft;
    this.content_1 = content;
    this.style_1 = style;
    this.family_1 = family;
    this.viewport_1 = viewport;
  }
  get_ink_18j3ib_k$() {
    var tmp0_elvis_lhs = this.content_1;
    return tmp0_elvis_lhs == null ? this.role_wr68n8_k$('onSurface') : tmp0_elvis_lhs;
  }
  role_wr68n8_k$(name) {
    var tmp0_elvis_lhs = this.roles_1.get_wei43m_k$(name);
    return tmp0_elvis_lhs == null ? new LightAndDark(Companion_getInstance_25().Black_1.get_roundedSpec_couhlr_k$(), Companion_getInstance_25().White_1.get_roundedSpec_couhlr_k$()) : tmp0_elvis_lhs;
  }
  named_kusfvj_k$(name) {
    return name === 'contentColor' ? this.get_ink_18j3ib_k$() : this.roles_1.get_wei43m_k$(name);
  }
  color_98f464_k$(value) {
    var tmp = Companion_instance_26;
    return tmp.of_s3dezg_k$(value, Inherited$named$ref(this));
  }
  paint_c7kytl_k$(value) {
    var tmp = Companion_instance_28;
    return tmp.of_s3dezg_k$(value, Inherited$named$ref(this));
  }
  inside_6w9k7g_k$(node, forModifiers) {
    var tmp0_elvis_lhs = get_array(node.props_1.get_6bo4tg_k$('provides'));
    var tmp$ret$0 = tmp0_elvis_lhs == null ? emptyList() : tmp0_elvis_lhs;
    var tmp0 = take(tmp$ret$0, 8);
    var destination = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
    var _iterator__ex2g4s = tmp0.iterator_jk1svi_k$();
    while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
      var element = _iterator__ex2g4s.next_20eer_k$();
      var tmp0_safe_receiver = get_fields(element);
      if (tmp0_safe_receiver == null)
        null;
      else {
        destination.add_utx5q5_k$(tmp0_safe_receiver);
      }
    }
    var destination_0 = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
    var _iterator__ex2g4s_0 = destination.iterator_jk1svi_k$();
    while (_iterator__ex2g4s_0.hasNext_bitz1p_k$()) {
      var element_0 = _iterator__ex2g4s_0.next_20eer_k$();
      if (!(forModifiers && isOn(element_0, 'isInner'))) {
        destination_0.add_utx5q5_k$(element_0);
      }
    }
    var accumulator = this;
    var _iterator__ex2g4s_1 = destination_0.iterator_jk1svi_k$();
    while (_iterator__ex2g4s_1.hasNext_bitz1p_k$()) {
      var element_1 = _iterator__ex2g4s_1.next_20eer_k$();
      var above = accumulator;
      var tmp0_elvis_lhs_0 = get_fields(element_1.get_wei43m_k$('colorScheme'));
      var this_0 = tmp0_elvis_lhs_0 == null ? emptyMap() : tmp0_elvis_lhs_0;
      var result = LinkedHashMap.new_kotlin_collections_LinkedHashMap_ga0any_k$();
      var _iterator__ex2g4s_2 = this_0.get_entries_p20ztl_k$().iterator_jk1svi_k$();
      while (_iterator__ex2g4s_2.hasNext_bitz1p_k$()) {
        var entry = _iterator__ex2g4s_2.next_20eer_k$();
        var it = entry.get_key_18j28a_k$();
        var this_1 = above.roles_1;
        if ((isInterface(this_1, KtMap) ? this_1 : THROW_CCE()).containsKey_aw81wo_k$(it)) {
          result.put_4fpzoq_k$(entry.get_key_18j28a_k$(), entry.get_value_j01efc_k$());
        }
      }
      var destination_1 = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
      var _iterator__ex2g4s_3 = result.get_entries_p20ztl_k$().iterator_jk1svi_k$();
      while (_iterator__ex2g4s_3.hasNext_bitz1p_k$()) {
        var element_2 = _iterator__ex2g4s_3.next_20eer_k$();
        var name = element_2.get_key_18j28a_k$();
        var value = element_2.get_value_j01efc_k$();
        var tmp0_safe_receiver_0 = inside$plain(above, value);
        var tmp;
        if (tmp0_safe_receiver_0 == null) {
          tmp = null;
        } else {
          tmp = to(name, tmp0_safe_receiver_0);
        }
        var tmp0_safe_receiver_1 = tmp;
        if (tmp0_safe_receiver_1 == null)
          null;
        else {
          destination_1.add_utx5q5_k$(tmp0_safe_receiver_1);
        }
      }
      var themed = above.copy$default_gyqhn2_k$(plus_2(above.roles_1, destination_1));
      var tmp0_elvis_lhs_1 = inside$plain(themed, element_1.get_wei43m_k$('contentColor'));
      var tmp6_content = tmp0_elvis_lhs_1 == null ? above.content_1 : tmp0_elvis_lhs_1;
      var tmp1_safe_receiver = get_fields(element_1.get_wei43m_k$('textStyle'));
      var tmp_0;
      if (tmp1_safe_receiver == null) {
        tmp_0 = null;
      } else {
        tmp_0 = above.style_1.merged_amtqv4_k$(tmp1_safe_receiver, Inherited$named$ref(themed));
      }
      var tmp2_elvis_lhs = tmp_0;
      var tmp7_style = tmp2_elvis_lhs == null ? above.style_1 : tmp2_elvis_lhs;
      var tmp3_elvis_lhs = get_string(element_1.get_wei43m_k$('fontFamily'));
      var tmp8_family = tmp3_elvis_lhs == null ? above.family_1 : tmp3_elvis_lhs;
      var tmp4_safe_receiver = get_string(element_1.get_wei43m_k$('layoutDirection'));
      var tmp5_elvis_lhs = tmp4_safe_receiver == null ? null : equals(tmp4_safe_receiver, 'Rtl');
      var tmp9_isRightToLeft = tmp5_elvis_lhs == null ? above.isRightToLeft_1 : tmp5_elvis_lhs;
      accumulator = themed.copy$default_gyqhn2_k$(VOID, VOID, VOID, tmp9_isRightToLeft, tmp6_content, tmp7_style, tmp8_family);
    }
    return accumulator;
  }
  inside$default_p7zug9_k$(node, forModifiers, $super) {
    forModifiers = forModifiers === VOID ? false : forModifiers;
    return $super === VOID ? this.inside_6w9k7g_k$(node, forModifiers) : $super.inside_6w9k7g_k$.call(this, node, forModifiers);
  }
  styleOf_kywu2w_k$(props) {
    var tmp0_safe_receiver = get_fields(props.get_wei43m_k$('style'));
    var tmp;
    if (tmp0_safe_receiver == null) {
      tmp = null;
    } else {
      var tmp_0 = Companion_getInstance_31().Bare_1;
      tmp = tmp_0.merged_amtqv4_k$(tmp0_safe_receiver, Inherited$named$ref(this));
    }
    var tmp1_elvis_lhs = tmp;
    var tmp_1 = tmp1_elvis_lhs == null ? this.style_1 : tmp1_elvis_lhs;
    return tmp_1.merged_amtqv4_k$(props, Inherited$named$ref(this));
  }
  font_iy44sf_k$(style, sp) {
    var tmp0_elvis_lhs = style.family_1;
    var name = tmp0_elvis_lhs == null ? this.family_1 : tmp0_elvis_lhs;
    var face;
    switch (name) {
      case 'Serif':
        face = Face_Serif_getInstance_0();
        break;
      case 'Monospace':
        face = Face_Monospaced_getInstance_0();
        break;
      default:
        face = Face_System_getInstance();
        break;
    }
    var tmp = this.points_1(sp);
    var tmp_0 = name === 'Condensed';
    var a = style.letterSpacing_1 / sp;
    var tmp$ret$0 = Math.max(a, -0.15);
    return new Font(tmp, style.weight_1, face, tmp_0, style.isItalic_1, style.hasMonospacedDigits_1, tmp$ret$0);
  }
  font$default_2h7idg_k$(style, sp, $super) {
    sp = sp === VOID ? style.size_1 : sp;
    return $super === VOID ? this.font_iy44sf_k$(style, sp) : $super.font_iy44sf_k$.call(this, style, sp);
  }
  caption_quilar_k$(points, weight, ink) {
    return new TextLook(this.font$default_2h7idg_k$(this.style_1).copy$default_z9rxmo_k$(points, weight, VOID, VOID, VOID, VOID, 0.0, points), ink, VOID, VOID, VOID, 1);
  }
  copy_jbtc5o_k$(roles, textGrowth, points, isRightToLeft, content, style, family, viewport) {
    return new Inherited(roles, textGrowth, points, isRightToLeft, content, style, family, viewport);
  }
  copy$default_gyqhn2_k$(roles, textGrowth, points, isRightToLeft, content, style, family, viewport, $super) {
    roles = roles === VOID ? this.roles_1 : roles;
    textGrowth = textGrowth === VOID ? this.textGrowth_1 : textGrowth;
    points = points === VOID ? this.points_1 : points;
    isRightToLeft = isRightToLeft === VOID ? this.isRightToLeft_1 : isRightToLeft;
    content = content === VOID ? this.content_1 : content;
    style = style === VOID ? this.style_1 : style;
    family = family === VOID ? this.family_1 : family;
    viewport = viewport === VOID ? this.viewport_1 : viewport;
    return $super === VOID ? this.copy_jbtc5o_k$(roles, textGrowth, points, isRightToLeft, content, style, family, viewport) : $super.copy_jbtc5o_k$.call(this, roles, textGrowth, points, isRightToLeft, content, style, family, viewport);
  }
  toString() {
    return 'Inherited(roles=' + toString_1(this.roles_1) + ', textGrowth=' + this.textGrowth_1 + ', points=' + toString_1(this.points_1) + ', isRightToLeft=' + this.isRightToLeft_1 + ', content=' + toString_0(this.content_1) + ', style=' + this.style_1.toString() + ', family=' + this.family_1 + ', viewport=' + toString_0(this.viewport_1) + ')';
  }
  hashCode() {
    var result = hashCode_0(this.roles_1);
    result = imul_0(result, 31) + getNumberHashCode(this.textGrowth_1) | 0;
    result = imul_0(result, 31) + hashCode_0(this.points_1) | 0;
    result = imul_0(result, 31) + getBooleanHashCode(this.isRightToLeft_1) | 0;
    result = imul_0(result, 31) + (this.content_1 == null ? 0 : hashCode_0(this.content_1)) | 0;
    result = imul_0(result, 31) + this.style_1.hashCode() | 0;
    result = imul_0(result, 31) + (this.family_1 == null ? 0 : getStringHashCode(this.family_1)) | 0;
    result = imul_0(result, 31) + (this.viewport_1 == null ? 0 : hashCode_0(this.viewport_1)) | 0;
    return result;
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof Inherited))
      return false;
    if (!equals(this.roles_1, other.roles_1))
      return false;
    if (!equals(this.textGrowth_1, other.textGrowth_1))
      return false;
    if (!equals(this.points_1, other.points_1))
      return false;
    if (!(this.isRightToLeft_1 === other.isRightToLeft_1))
      return false;
    if (!equals(this.content_1, other.content_1))
      return false;
    if (!this.style_1.equals(other.style_1))
      return false;
    if (!(this.family_1 == other.family_1))
      return false;
    if (!equals(this.viewport_1, other.viewport_1))
      return false;
    return true;
  }
}
class NoticeColors {
  constructor(page, pill, border, text, secondaryText) {
    this.page_1 = page;
    this.pill_1 = pill;
    this.border_1 = border;
    this.text_1 = text;
    this.secondaryText_1 = secondaryText;
  }
}
class LayoutServices {
  constructor(measurer, words, noticeColors, imageRatio, watched, raisesSmallText, loadsPictures, grown) {
    var tmp;
    if (watched === VOID) {
      tmp = LayoutServices$_init_$lambda_ttj4v1;
    } else {
      tmp = watched;
    }
    watched = tmp;
    raisesSmallText = raisesSmallText === VOID ? true : raisesSmallText;
    loadsPictures = loadsPictures === VOID ? true : loadsPictures;
    var tmp_0;
    if (grown === VOID) {
      tmp_0 = LayoutServices$_init_$lambda_ttj4v1_0;
    } else {
      tmp_0 = grown;
    }
    grown = tmp_0;
    this.measurer_1 = measurer;
    this.words_1 = words;
    this.noticeColors_1 = noticeColors;
    this.imageRatio_1 = imageRatio;
    this.watched_1 = watched;
    this.raisesSmallText_1 = raisesSmallText;
    this.loadsPictures_1 = loadsPictures;
    this.grown_1 = grown;
    this.budget_1 = new MeasureBudget();
  }
  forAnotherPass_b2rsx7_k$() {
    return new LayoutServices(this.measurer_1, this.words_1, this.noticeColors_1, this.imageRatio_1, this.watched_1, this.raisesSmallText_1, this.loadsPictures_1, this.grown_1);
  }
}
class Modifiers {
  constructor(request, services) {
    this.request_1 = request;
    this.services_1 = services;
  }
  around_kvzqyh_k$(core, node, steps, path, inside, saysLabel) {
    var target = targetOf(this, node);
    var tmp$ret$0;
    $l$block: {
      var index = 0;
      var _iterator__ex2g4s = steps.iterator_jk1svi_k$();
      while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
        var item = _iterator__ex2g4s.next_20eer_k$();
        if (get_name(item) === 'clickable') {
          tmp$ret$0 = index;
          break $l$block;
        }
        index = index + 1 | 0;
      }
      tmp$ret$0 = -1;
    }
    var this_0 = tmp$ret$0;
    var tmp;
    if (!(target == null)) {
      tmp = this_0;
    } else {
      tmp = null;
    }
    var clickable = tmp;
    var tmp0 = get_entries_0();
    var tmp$ret$4;
    $l$block_0: {
      var _iterator__ex2g4s_0 = tmp0.iterator_jk1svi_k$();
      while (_iterator__ex2g4s_0.hasNext_bitz1p_k$()) {
        var element = _iterator__ex2g4s_0.next_20eer_k$();
        var tmp0_safe_receiver = node.get_clickable_nz74qv_k$();
        if (element.name_1 === get_string(tmp0_safe_receiver == null ? null : tmp0_safe_receiver.get_6bo4tg_k$('role'))) {
          tmp$ret$4 = element;
          break $l$block_0;
        }
      }
      tmp$ret$4 = null;
    }
    var tmp0_elvis_lhs = tmp$ret$4;
    var role = tmp0_elvis_lhs == null ? TapRole_Button_getInstance() : tmp0_elvis_lhs;
    var area = {_v: null};
    var marks = {_v: 0};
    var accumulator = core;
    if (!steps.isEmpty_y1axqb_k$()) {
      var iterator = steps.listIterator_70e65o_k$(steps.get_size_woubt6_k$());
      while (iterator.hasPrevious_qh0629_k$()) {
        var index_0 = iterator.previousIndex_4qtyw5_k$();
        var tmp2 = iterator.previous_l2dfd5_k$();
        var tmp4 = accumulator;
        var tmp$ret$7;
        $l$block_1: {
          if (!(index_0 === clickable) || target == null) {
            tmp$ret$7 = wrapped(this, tmp4, tmp2, node, inside);
            break $l$block_1;
          }
          var tmp0_0 = take(steps, index_0);
          var tmp$ret$8;
          $l$block_2: {
            var iterator_0 = tmp0_0.listIterator_70e65o_k$(tmp0_0.get_size_woubt6_k$());
            while (iterator_0.hasPrevious_qh0629_k$()) {
              var element_0 = iterator_0.previous_l2dfd5_k$();
              if (get_name(element_0) === 'clip') {
                tmp$ret$8 = element_0;
                break $l$block_2;
              }
            }
            tmp$ret$8 = null;
          }
          var tmp0_safe_receiver_0 = tmp$ret$8;
          var tmp_0;
          if (tmp0_safe_receiver_0 == null) {
            tmp_0 = null;
          } else {
            tmp_0 = Companion_getInstance_29().of_r5qjd7_k$(getOrNull_1(tmp0_safe_receiver_0, 1), inside.isRightToLeft_1);
          }
          var tmp1_elvis_lhs = tmp_0;
          var edge = tmp1_elvis_lhs == null ? node.type_1 === 'Canvas' && !role.equals(TapRole_Button_getInstance()) ? Companion_getInstance_29().Capsule_1 : Companion_getInstance_29().Rectangle_1 : tmp1_elvis_lhs;
          tmp$ret$7 = tmp4.drawnBy_7j0j77_k$(Modifiers$around$lambda(area, edge, target, path, this, marks, inside, node));
        }
        accumulator = tmp$ret$7;
      }
    }
    var view = accumulator;
    var label = get_label(node);
    if (!(target == null)) {
      var tmp_1;
      if (target instanceof Act) {
        tmp_1 = this.request_1.tapped_1.get_values_ksazhn_k$().contains_aljjnj_k$(target.action_1);
      } else {
        tmp_1 = false;
      }
      var isUnderWay = tmp_1;
      var tmp1_safe_receiver = node.get_clickable_nz74qv_k$();
      var tmp2_safe_receiver = get_bool(tmp1_safe_receiver == null ? null : tmp1_safe_receiver.get_6bo4tg_k$('checked'));
      var tmp_2;
      if (tmp2_safe_receiver == null) {
        tmp_2 = null;
      } else {
        tmp_2 = isUnderWay ? !tmp2_safe_receiver || role.equals(TapRole_RadioButton_getInstance()) : tmp2_safe_receiver;
      }
      var isChecked = tmp_2;
      var tmp3_safe_receiver = node.get_clickable_nz74qv_k$();
      var tmp_3;
      if (tmp3_safe_receiver == null) {
        tmp_3 = null;
      } else {
        var tmp0_elvis_lhs_0 = tmp3_safe_receiver.get_6bo4tg_k$('action');
        tmp_3 = tmp0_elvis_lhs_0 == null ? tmp3_safe_receiver.get_6bo4tg_k$('url') : tmp0_elvis_lhs_0;
      }
      var group = toString_0(tmp_3);
      var tmp_4 = view;
      view = tmp_4.drawnBy_7j0j77_k$(Modifiers$around$lambda_0(marks, area, group, target, label, saysLabel, this, isChecked, role, path));
    } else if (!(label == null) && !saysLabel) {
      var holdsControls = node.contains_dwqvbo_k$(Modifiers$around$lambda_1);
      var tmp_5 = view;
      view = tmp_5.drawnBy_7j0j77_k$(Modifiers$around$lambda_2(holdsControls, label));
    }
    var place = around$first(steps, ['align', 'alignByBaseline', 'matchParentSize']);
    var tmp_6 = this.services_1.watched_1(path, true, view);
    var tmp4_safe_receiver = around$first(steps, ['weight']);
    var tmp_7;
    if (tmp4_safe_receiver == null) {
      tmp_7 = null;
    } else {
      var tmp0_elvis_lhs_1 = get_length(getOrNull_1(tmp4_safe_receiver, 1));
      tmp_7 = coerceAtLeast_0(tmp0_elvis_lhs_1 == null ? 0.0 : tmp0_elvis_lhs_1, 1.0E-4);
    }
    var tmp5_elvis_lhs = tmp_7;
    var tmp_8 = tmp5_elvis_lhs == null ? 0.0 : tmp5_elvis_lhs;
    var tmp6_safe_receiver = around$first(steps, ['weight']);
    var tmp_9 = !(get_bool(tmp6_safe_receiver == null ? null : getOrNull_1(tmp6_safe_receiver, 2)) === false);
    var tmp_10 = Companion_getInstance_27();
    var tmp_11 = tmp_10.of_ml0nxs_k$(place == null ? null : getOrNull_1(place, 1));
    var tmp_12 = (place == null ? null : get_name(place)) === 'alignByBaseline';
    return new Part(tmp_6, tmp_8, tmp_9, tmp_11, tmp_12, (place == null ? null : get_name(place)) === 'matchParentSize');
  }
}
class Pill {
  constructor(view, box, short) {
    this.view_1 = view;
    this.box_1 = box;
    this.short_1 = short;
  }
  component1_7eebsc_k$() {
    return this.view_1;
  }
  component2_7eebsb_k$() {
    return this.box_1;
  }
  component3_7eebsa_k$() {
    return this.short_1;
  }
  toString() {
    return 'Pill(view=' + toString_1(this.view_1) + ', box=' + this.box_1.toString() + ', short=' + this.short_1 + ')';
  }
  hashCode() {
    var result = hashCode_0(this.view_1);
    result = imul_0(result, 31) + this.box_1.hashCode() | 0;
    result = imul_0(result, 31) + (this.short_1 == null ? 0 : getStringHashCode(this.short_1)) | 0;
    return result;
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof Pill))
      return false;
    if (!equals(this.view_1, other.view_1))
      return false;
    if (!this.box_1.equals(other.box_1))
      return false;
    if (!(this.short_1 == other.short_1))
      return false;
    return true;
  }
}
class Companion_20 {
  constructor() {
    Companion_instance_20 = this;
    this.PILL_MARGIN_1 = 8.0;
    this.pillShape_1 = Rounded_0.new_com_anthropic_claude_madewidget_bitmaprenderer_tree_ShapeKind_Rounded_f0ulz2_k$(12.0);
  }
}
class NoticeViews {
  constructor(services, textGrowth, isTextLarge, isRightToLeft, isTapped) {
    Companion_getInstance_20();
    this.services_1 = services;
    this.textGrowth_1 = textGrowth;
    this.isTextLarge_1 = isTextLarge;
    this.isRightToLeft_1 = isRightToLeft;
    this.isTapped_1 = isTapped;
    this.colors_1 = this.services_1.noticeColors_1;
  }
  placeOf_r0jzz5_k$(notice, canvas) {
    return pill(this, notice, canvas).box_1;
  }
  drawOverPicture_pwdj6u_k$(notice, pass) {
    var _destruct__k2r9zo = pill(this, notice, pass.bounds_1);
    var pill_0 = _destruct__k2r9zo.component1_7eebsc_k$();
    var box = _destruct__k2r9zo.component2_7eebsb_k$();
    var short = _destruct__k2r9zo.component3_7eebsa_k$();
    pass.notice_1 = box;
    var tmp0 = pass.get_openTaps_uvpug3_k$();
    var destination = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
    var _iterator__ex2g4s = tmp0.iterator_jk1svi_k$();
    while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
      var element = _iterator__ex2g4s.next_20eer_k$();
      if (runs(element, notice.waiting_1)) {
        destination.add_utx5q5_k$(element);
      }
    }
    var waiting = destination;
    var shape = notice.offer_1 == null ? Companion_getInstance_20().pillShape_1 : Rounded_0.new_com_anthropic_claude_madewidget_bitmaprenderer_tree_ShapeKind_Rounded_f0ulz2_k$(get_height(box) / 2);
    pass.shape$default_tljjya_k$(pass.outline_bz33gr_k$(shape, box), notice.offer_1 == null ? this.colors_1.pill_1 : this.colors_1.text_1);
    pass.strokeInside_lf9b5k_k$(shape, box, new Solid(pass.color_ika3yj_k$(notice.offer_1 == null ? this.colors_1.border_1 : this.colors_1.page_1.faded_i2m1pa_k$(0.6))), new Stroke(0.5));
    var area = notice.offer_1 == null ? box : box.copy$default_6ytg3d_k$(VOID, VOID, VOID, pass.bounds_1.bottom_1);
    tell(this, notice, pass, area, short, NoticeViews$drawOverPicture$lambda(pill_0, pass, box));
    var _iterator__ex2g4s_0 = waiting.iterator_jk1svi_k$();
    while (_iterator__ex2g4s_0.hasNext_bitz1p_k$()) {
      var element_0 = _iterator__ex2g4s_0.next_20eer_k$();
      pass.keepOpen_qo444m_k$(element_0);
    }
  }
  drawInPlaceOfWidget_h1p2kd_k$(notice, pass, isBare) {
    var canvas = pass.bounds_1;
    if (isBare && !(notice == null)) {
      return tell(this, notice, pass, canvas, VOID, NoticeViews$drawInPlaceOfWidget$lambda(this, notice, pass, canvas));
    }
    pass.shape$default_tljjya_k$(new Rounded(canvas), this.colors_1.page_1);
    if (notice == null)
      return Unit_instance;
    var isSmall = get_width(canvas) < 250;
    var words = isSmall ? drawInPlaceOfWidget$words(this, notice, 15.0, 13.0) : drawInPlaceOfWidget$words(this, notice, 20.0, 15.0);
    var icon_0 = icon(this.services_1, notice.icon_1, false, get_paint(this.colors_1.secondaryText_1), this.isRightToLeft_1, VOID, isSmall ? 28.0 : 32.0);
    var tmp0_safe_receiver = notice.button_1;
    var tmp;
    if (tmp0_safe_receiver == null) {
      tmp = null;
    } else {
      var _destruct__k2r9zo = isSmall ? to(13.0, 12.0) : to(15.0, 16.0);
      var size = _destruct__k2r9zo.component1_7eebsc_k$();
      var side = _destruct__k2r9zo.component2_7eebsb_k$();
      var tmp_0 = text(this, tmp0_safe_receiver, size, 600, this.colors_1.page_1, 'Center').padded$default_8hpv9b_k$(side, 8.0, side, 8.0);
      tmp = tmp_0.drawnBy_7j0j77_k$(NoticeViews$drawInPlaceOfWidget$lambda_0(pass, this));
    }
    var tmp1_safe_receiver = tmp;
    var tmp_1;
    if (tmp1_safe_receiver == null) {
      tmp_1 = null;
    } else {
      var tmp_2;
      if (drawInPlaceOfWidget$padded(isSmall, tmp1_safe_receiver).measure_luen6c_k$(new Constraints(VOID, get_width(canvas))).squeezed_1 === 0) {
        tmp_2 = tmp1_safe_receiver;
      } else {
        tmp_2 = null;
      }
      tmp_1 = tmp_2;
    }
    var button = tmp_1;
    var tmp0 = listOf_0([button, null]);
    var destination = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
    var _iterator__ex2g4s = tmp0.iterator_jk1svi_k$();
    while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
      var element = _iterator__ex2g4s.next_20eer_k$();
      var this_0 = listOf_0([icon_0, null]);
      var destination_0 = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(this_0, 10));
      var _iterator__ex2g4s_0 = this_0.iterator_jk1svi_k$();
      while (_iterator__ex2g4s_0.hasNext_bitz1p_k$()) {
        var item = _iterator__ex2g4s_0.next_20eer_k$();
        var tmp$ret$9 = drawInPlaceOfWidget$padded(isSmall, stack(this, false, isSmall ? 16.0 : 20.0, 0.5, [item, words, element]));
        destination_0.add_utx5q5_k$(tmp$ret$9);
      }
      var list = destination_0;
      addAll(destination, list);
    }
    var tmp$ret$10;
    $l$block: {
      var _iterator__ex2g4s_1 = destination.iterator_jk1svi_k$();
      while (_iterator__ex2g4s_1.hasNext_bitz1p_k$()) {
        var element_0 = _iterator__ex2g4s_1.next_20eer_k$();
        if (element_0.measure_luen6c_k$(new Constraints(VOID, get_width(canvas))).height_1 <= get_height(canvas)) {
          tmp$ret$10 = element_0;
          break $l$block;
        }
      }
      tmp$ret$10 = null;
    }
    var tmp2_elvis_lhs = tmp$ret$10;
    var tmp_3;
    if (tmp2_elvis_lhs == null) {
      var this_1 = drawInPlaceOfWidget$words(this, notice, 13.0, 11.0).padded$default_8hpv9b_k$(8.0, 8.0, 8.0, 8.0);
      var tmp0_0 = pass.notes_1;
      var element_1 = 'the notice is in its smallest type';
      tmp0_0.add_utx5q5_k$(element_1);
      tmp_3 = this_1;
    } else {
      tmp_3 = tmp2_elvis_lhs;
    }
    var content = tmp_3;
    tell(this, notice, pass, canvas, VOID, NoticeViews$drawInPlaceOfWidget$lambda_1(content, pass, canvas));
  }
}
class Part {
  constructor(view, weight, fillsWeight, align, isOnBaseline, matchesParent) {
    weight = weight === VOID ? 0.0 : weight;
    fillsWeight = fillsWeight === VOID ? true : fillsWeight;
    align = align === VOID ? null : align;
    isOnBaseline = isOnBaseline === VOID ? false : isOnBaseline;
    matchesParent = matchesParent === VOID ? false : matchesParent;
    this.view_1 = view;
    this.weight_1 = weight;
    this.fillsWeight_1 = fillsWeight;
    this.align_1 = align;
    this.isOnBaseline_1 = isOnBaseline;
    this.matchesParent_1 = matchesParent;
  }
}
class Companion_21 {
  of_ml0nxs_k$(value) {
    var tmp0_safe_receiver = get_array(value);
    var tmp;
    if (tmp0_safe_receiver == null) {
      tmp = null;
    } else {
      var tmp0_elvis_lhs = get_length(getOrNull_1(tmp0_safe_receiver, 1));
      tmp = new Arrangement(tmp0_elvis_lhs == null ? 0.0 : tmp0_elvis_lhs, of$share(getOrNull_1(tmp0_safe_receiver, 2)));
    }
    var tmp1_elvis_lhs = tmp;
    var tmp_0;
    if (tmp1_elvis_lhs == null) {
      var tmp_1 = of$share(value);
      var tmp0_elvis_lhs_0 = get_string(value);
      var tmp$ret$2 = tmp0_elvis_lhs_0 == null ? '' : tmp0_elvis_lhs_0;
      tmp_0 = new Arrangement(VOID, tmp_1, tmp$ret$2);
    } else {
      tmp_0 = tmp1_elvis_lhs;
    }
    return tmp_0;
  }
}
class Arrangement {
  constructor(space, group, spread) {
    space = space === VOID ? 0.0 : space;
    group = group === VOID ? 0.0 : group;
    spread = spread === VOID ? null : spread;
    this.space_1 = space;
    this.group_1 = group;
    this.spread_1 = spread;
  }
  places_d079cj_k$(total, sizes) {
    var free = total - sum_0(sizes);
    var tmp;
    switch (this.spread_1) {
      case 'SpaceBetween':

        var a = sizes.get_size_woubt6_k$() - 1 | 0;
        var tmp$ret$0 = Math.max(a, 1);
        tmp = to(0.0, free / tmp$ret$0);
        break;
      case 'SpaceAround':
        tmp = to(free / sizes.get_size_woubt6_k$() / 2, free / sizes.get_size_woubt6_k$());
        break;
      case 'SpaceEvenly':
        tmp = to(free / (sizes.get_size_woubt6_k$() + 1 | 0), free / (sizes.get_size_woubt6_k$() + 1 | 0));
        break;
      case null:
        return spaced(this, total, sizes);
      default:
        tmp = to(free * this.group_1, 0.0);
        break;
    }
    var _destruct__k2r9zo = tmp;
    var first = _destruct__k2r9zo.component1_7eebsc_k$();
    var gap = _destruct__k2r9zo.component2_7eebsb_k$();
    var tmp$ret$1;
    $l$block: {
      var estimatedSize = collectionSizeOrDefault(sizes, 9);
      if (estimatedSize === 0) {
        tmp$ret$1 = listOf(first);
        break $l$block;
      }
      var this_0 = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(estimatedSize + 1 | 0);
      this_0.add_utx5q5_k$(first);
      var result = this_0;
      var accumulator = first;
      var _iterator__ex2g4s = sizes.iterator_jk1svi_k$();
      while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
        var element = _iterator__ex2g4s.next_20eer_k$();
        accumulator = accumulator + element + gap;
        result.add_utx5q5_k$(accumulator);
      }
      tmp$ret$1 = result;
    }
    return dropLast(tmp$ret$1, 1);
  }
}
class ShapedText {
  constructor(advances, breaks, ascent, descent) {
    this.advances_1 = advances;
    this.breaks_1 = breaks;
    this.ascent_1 = ascent;
    this.descent_1 = descent;
  }
}
class Overflow extends Enum {}
class TextLook {
  constructor(font, paint, align, isRightToLeft, lineHeight, maxLines, minLines, overflow, wraps, minScale, decoration, shadow, spoken, name, sp) {
    align = align === VOID ? 'Start' : align;
    isRightToLeft = isRightToLeft === VOID ? false : isRightToLeft;
    lineHeight = lineHeight === VOID ? null : lineHeight;
    maxLines = maxLines === VOID ? 2147483647 : maxLines;
    minLines = minLines === VOID ? 1 : minLines;
    overflow = overflow === VOID ? Overflow_Clip_getInstance() : overflow;
    wraps = wraps === VOID ? true : wraps;
    minScale = minScale === VOID ? 1.0 : minScale;
    decoration = decoration === VOID ? 'None' : decoration;
    shadow = shadow === VOID ? null : shadow;
    spoken = spoken === VOID ? null : spoken;
    name = name === VOID ? null : name;
    sp = sp === VOID ? font.size_1 : sp;
    this.font_1 = font;
    this.paint_1 = paint;
    this.align_1 = align;
    this.isRightToLeft_1 = isRightToLeft;
    this.lineHeight_1 = lineHeight;
    this.maxLines_1 = maxLines;
    this.minLines_1 = minLines;
    this.overflow_1 = overflow;
    this.wraps_1 = wraps;
    this.minScale_1 = minScale;
    this.decoration_1 = decoration;
    this.shadow_1 = shadow;
    this.spoken_1 = spoken;
    this.name_1 = name;
    this.sp_1 = sp;
  }
  get_leftShare_xwa5ch_k$() {
    switch (this.align_1) {
      case 'Center':
        return 0.5;
      case 'Left':
        return 0.0;
      case 'Right':
        return 1.0;
      default:
        return fromLeft(this.align_1 === 'End' ? 1.0 : 0.0, this.isRightToLeft_1);
    }
  }
  toString() {
    return 'TextLook';
  }
  copy_v01roq_k$(font, paint, align, isRightToLeft, lineHeight, maxLines, minLines, overflow, wraps, minScale, decoration, shadow, spoken, name, sp) {
    return new TextLook(font, paint, align, isRightToLeft, lineHeight, maxLines, minLines, overflow, wraps, minScale, decoration, shadow, spoken, name, sp);
  }
  copy$default_oc3qjl_k$(font, paint, align, isRightToLeft, lineHeight, maxLines, minLines, overflow, wraps, minScale, decoration, shadow, spoken, name, sp, $super) {
    font = font === VOID ? this.font_1 : font;
    paint = paint === VOID ? this.paint_1 : paint;
    align = align === VOID ? this.align_1 : align;
    isRightToLeft = isRightToLeft === VOID ? this.isRightToLeft_1 : isRightToLeft;
    lineHeight = lineHeight === VOID ? this.lineHeight_1 : lineHeight;
    maxLines = maxLines === VOID ? this.maxLines_1 : maxLines;
    minLines = minLines === VOID ? this.minLines_1 : minLines;
    overflow = overflow === VOID ? this.overflow_1 : overflow;
    wraps = wraps === VOID ? this.wraps_1 : wraps;
    minScale = minScale === VOID ? this.minScale_1 : minScale;
    decoration = decoration === VOID ? this.decoration_1 : decoration;
    shadow = shadow === VOID ? this.shadow_1 : shadow;
    spoken = spoken === VOID ? this.spoken_1 : spoken;
    name = name === VOID ? this.name_1 : name;
    sp = sp === VOID ? this.sp_1 : sp;
    return $super === VOID ? this.copy_v01roq_k$(font, paint, align, isRightToLeft, lineHeight, maxLines, minLines, overflow, wraps, minScale, decoration, shadow, spoken, name, sp) : $super.copy_v01roq_k$.call(this, font, paint, align, isRightToLeft, lineHeight, maxLines, minLines, overflow, wraps, minScale, decoration, shadow, spoken, name, sp);
  }
  hashCode() {
    var result = this.font_1.hashCode();
    result = imul_0(result, 31) + hashCode_0(this.paint_1) | 0;
    result = imul_0(result, 31) + getStringHashCode(this.align_1) | 0;
    result = imul_0(result, 31) + getBooleanHashCode(this.isRightToLeft_1) | 0;
    result = imul_0(result, 31) + (this.lineHeight_1 == null ? 0 : getNumberHashCode(this.lineHeight_1)) | 0;
    result = imul_0(result, 31) + this.maxLines_1 | 0;
    result = imul_0(result, 31) + this.minLines_1 | 0;
    result = imul_0(result, 31) + this.overflow_1.hashCode() | 0;
    result = imul_0(result, 31) + getBooleanHashCode(this.wraps_1) | 0;
    result = imul_0(result, 31) + getNumberHashCode(this.minScale_1) | 0;
    result = imul_0(result, 31) + getStringHashCode(this.decoration_1) | 0;
    result = imul_0(result, 31) + (this.shadow_1 == null ? 0 : hashCode_0(this.shadow_1)) | 0;
    result = imul_0(result, 31) + (this.spoken_1 == null ? 0 : getStringHashCode(this.spoken_1)) | 0;
    result = imul_0(result, 31) + (this.name_1 == null ? 0 : getStringHashCode(this.name_1)) | 0;
    result = imul_0(result, 31) + getNumberHashCode(this.sp_1) | 0;
    return result;
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof TextLook))
      return false;
    if (!this.font_1.equals(other.font_1))
      return false;
    if (!equals(this.paint_1, other.paint_1))
      return false;
    if (!(this.align_1 === other.align_1))
      return false;
    if (!(this.isRightToLeft_1 === other.isRightToLeft_1))
      return false;
    if (!equals(this.lineHeight_1, other.lineHeight_1))
      return false;
    if (!(this.maxLines_1 === other.maxLines_1))
      return false;
    if (!(this.minLines_1 === other.minLines_1))
      return false;
    if (!this.overflow_1.equals(other.overflow_1))
      return false;
    if (!(this.wraps_1 === other.wraps_1))
      return false;
    if (!equals(this.minScale_1, other.minScale_1))
      return false;
    if (!(this.decoration_1 === other.decoration_1))
      return false;
    if (!equals(this.shadow_1, other.shadow_1))
      return false;
    if (!(this.spoken_1 == other.spoken_1))
      return false;
    if (!(this.name_1 == other.name_1))
      return false;
    if (!equals(this.sp_1, other.sp_1))
      return false;
    return true;
  }
}
class TextLine {
  constructor(text, width, isRightToLeft) {
    isRightToLeft = isRightToLeft === VOID ? false : isRightToLeft;
    this.text_1 = text;
    this.width_1 = width;
    this.isRightToLeft_1 = isRightToLeft;
  }
  get_directed_rqg6i7_k$() {
    return firstStrongIsRightToLeft(this.text_1) === true === this.isRightToLeft_1 ? this.text_1 : (this.isRightToLeft_1 ? '\u200F' : '\u200E') + this.text_1;
  }
}
class TextBlock {
  constructor(scale, lines, isCut, isTooWide, breaksAWord) {
    isTooWide = isTooWide === VOID ? false : isTooWide;
    breaksAWord = breaksAWord === VOID ? false : breaksAWord;
    this.scale_1 = scale;
    this.lines_1 = lines;
    this.isCut_1 = isCut;
    this.isTooWide_1 = isTooWide;
    this.breaksAWord_1 = breaksAWord;
    var tmp = this;
    var iterator = this.lines_1.iterator_jk1svi_k$();
    if (!iterator.hasNext_bitz1p_k$())
      throw NoSuchElementException.new_kotlin_NoSuchElementException_wy3d4q_k$();
    var maxValue = iterator.next_20eer_k$().width_1;
    while (iterator.hasNext_bitz1p_k$()) {
      var v = iterator.next_20eer_k$().width_1;
      var a = maxValue;
      maxValue = Math.max(a, v);
    }
    tmp.width_1 = maxValue;
  }
}
class Clock {
  constructor(samples, isLive, endsAt, staleAt, baseEpochMillis, countsDown, pattern, timeZone) {
    baseEpochMillis = baseEpochMillis === VOID ? new Long(0, 0) : baseEpochMillis;
    countsDown = countsDown === VOID ? false : countsDown;
    pattern = pattern === VOID ? null : pattern;
    timeZone = timeZone === VOID ? null : timeZone;
    this.samples_1 = samples;
    this.isLive_1 = isLive;
    this.endsAt_1 = endsAt;
    this.staleAt_1 = staleAt;
    this.baseEpochMillis_1 = baseEpochMillis;
    this.countsDown_1 = countsDown;
    this.pattern_1 = pattern;
    this.timeZone_1 = timeZone;
  }
}
class TextView {
  constructor(services, text, look, clock, path) {
    clock = clock === VOID ? null : clock;
    path = path === VOID ? null : path;
    this.services_1 = services;
    this.text_1 = text;
    this.look_1 = look;
    this.clock_1 = clock;
    this.path_1 = path;
    var tmp = this;
    var tmp_0 = LazyThreadSafetyMode_NONE_getInstance();
    tmp.shaped$delegate_1 = lazy(tmp_0, TextView$shaped$delegate$lambda(this));
    var tmp_1 = this;
    var tmp_2;
    var tmp0 = this.text_1;
    var tmp$ret$0;
    $l$block: {
      var inductionVariable = 0;
      while (inductionVariable < charSequenceLength(tmp0)) {
        var element = charSequenceGet(tmp0, inductionVariable);
        inductionVariable = inductionVariable + 1 | 0;
        if (((_Char___init__impl__6a9atx(1536) <= element ? element <= _Char___init__impl__6a9atx(4255) : false) || (_Char___init__impl__6a9atx(6016) <= element ? element <= _Char___init__impl__6a9atx(6143) : false)) && isLetter(element)) {
          tmp$ret$0 = true;
          break $l$block;
        }
      }
      tmp$ret$0 = false;
    }
    if (tmp$ret$0) {
      tmp_2 = 0.1 * this.look_1.font_1.size_1;
    } else {
      tmp_2 = 0.0;
    }
    tmp_1.margin_1 = tmp_2;
    var tmp_3 = this;
    var tmp_4 = LazyThreadSafetyMode_NONE_getInstance();
    tmp_3.reach$delegate_1 = lazy(tmp_4, TextView$reach$delegate$lambda(this));
    var tmp_5 = this;
    var tmp_6 = LazyThreadSafetyMode_NONE_getInstance();
    tmp_5.inkEnds$delegate_1 = lazy(tmp_6, TextView$inkEnds$delegate$lambda(this));
    var tmp_7 = this;
    var tmp_8 = LazyThreadSafetyMode_NONE_getInstance();
    tmp_7.widest$delegate_1 = lazy(tmp_8, TextView$widest$delegate$lambda(this));
    var tmp_9 = this;
    tmp_9.view_1 = new View(this.services_1.budget_1, TextView$view$lambda(this));
  }
}
class Constraints {
  constructor(minWidth, maxWidth, minHeight, maxHeight, isIntrinsic) {
    minWidth = minWidth === VOID ? 0.0 : minWidth;
    maxWidth = maxWidth === VOID ? Infinity : maxWidth;
    minHeight = minHeight === VOID ? 0.0 : minHeight;
    maxHeight = maxHeight === VOID ? Infinity : maxHeight;
    isIntrinsic = isIntrinsic === VOID ? false : isIntrinsic;
    this.minWidth_1 = minWidth;
    this.maxWidth_1 = maxWidth;
    this.minHeight_1 = minHeight;
    this.maxHeight_1 = maxHeight;
    this.isIntrinsic_1 = isIntrinsic;
  }
  get_loose_iusghh_k$() {
    return this.copy$default_6v5nxh_k$(0.0, VOID, 0.0);
  }
  get_flipped_bhstpj_k$() {
    return new Constraints(this.minHeight_1, this.maxHeight_1, this.minWidth_1, this.maxWidth_1, this.isIntrinsic_1);
  }
  width_h0xe6_k$(wanted) {
    return coerceIn(wanted, this.minWidth_1, this.maxWidth_1);
  }
  height_21djpr_k$(wanted) {
    return coerceIn(wanted, this.minHeight_1, this.maxHeight_1);
  }
  fixed_vby2xi_k$(width, height) {
    var tmp = width == null ? this.minWidth_1 : width;
    var tmp_0 = width == null ? this.maxWidth_1 : width;
    var tmp_1 = height == null ? this.minHeight_1 : height;
    return new Constraints(tmp, tmp_0, tmp_1, height == null ? this.maxHeight_1 : height, this.isIntrinsic_1);
  }
  fixed$default_50vks2_k$(width, height, $super) {
    width = width === VOID ? null : width;
    height = height === VOID ? null : height;
    return $super === VOID ? this.fixed_vby2xi_k$(width, height) : $super.fixed_vby2xi_k$.call(this, width, height);
  }
  squeezes_b72gf_k$(width, height) {
    return width > this.maxWidth_1 + 2.0 && (this.minWidth_1 < this.maxWidth_1 || this.maxWidth_1 === 0.0) || (height > this.maxHeight_1 + 2.0 && (this.minHeight_1 < this.maxHeight_1 || this.maxHeight_1 === 0.0));
  }
  copy_tojlbk_k$(minWidth, maxWidth, minHeight, maxHeight, isIntrinsic) {
    return new Constraints(minWidth, maxWidth, minHeight, maxHeight, isIntrinsic);
  }
  copy$default_6v5nxh_k$(minWidth, maxWidth, minHeight, maxHeight, isIntrinsic, $super) {
    minWidth = minWidth === VOID ? this.minWidth_1 : minWidth;
    maxWidth = maxWidth === VOID ? this.maxWidth_1 : maxWidth;
    minHeight = minHeight === VOID ? this.minHeight_1 : minHeight;
    maxHeight = maxHeight === VOID ? this.maxHeight_1 : maxHeight;
    isIntrinsic = isIntrinsic === VOID ? this.isIntrinsic_1 : isIntrinsic;
    return $super === VOID ? this.copy_tojlbk_k$(minWidth, maxWidth, minHeight, maxHeight, isIntrinsic) : $super.copy_tojlbk_k$.call(this, minWidth, maxWidth, minHeight, maxHeight, isIntrinsic);
  }
  toString() {
    return 'Constraints(minWidth=' + this.minWidth_1 + ', maxWidth=' + this.maxWidth_1 + ', minHeight=' + this.minHeight_1 + ', maxHeight=' + this.maxHeight_1 + ', isIntrinsic=' + this.isIntrinsic_1 + ')';
  }
  hashCode() {
    var result = getNumberHashCode(this.minWidth_1);
    result = imul_0(result, 31) + getNumberHashCode(this.maxWidth_1) | 0;
    result = imul_0(result, 31) + getNumberHashCode(this.minHeight_1) | 0;
    result = imul_0(result, 31) + getNumberHashCode(this.maxHeight_1) | 0;
    result = imul_0(result, 31) + getBooleanHashCode(this.isIntrinsic_1) | 0;
    return result;
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof Constraints))
      return false;
    if (!equals(this.minWidth_1, other.minWidth_1))
      return false;
    if (!equals(this.maxWidth_1, other.maxWidth_1))
      return false;
    if (!equals(this.minHeight_1, other.minHeight_1))
      return false;
    if (!equals(this.maxHeight_1, other.maxHeight_1))
      return false;
    if (!(this.isIntrinsic_1 === other.isIntrinsic_1))
      return false;
    return true;
  }
}
class Measured {
  constructor(width, height, baseline, squeezed, draw) {
    baseline = baseline === VOID ? null : baseline;
    squeezed = squeezed === VOID ? 0 : squeezed;
    var tmp;
    if (draw === VOID) {
      tmp = Measured$_init_$lambda_32rojp;
    } else {
      tmp = draw;
    }
    draw = tmp;
    this.width_1 = width;
    this.height_1 = height;
    this.baseline_1 = baseline;
    this.squeezed_1 = squeezed;
    this.draw_1 = draw;
  }
}
class Placed {
  constructor(part, x, y) {
    this.part_1 = part;
    this.x_1 = x;
    this.y_1 = y;
  }
}
class Companion_22 {
  constructor() {
    this.FULL_1 = 400000;
  }
}
class MeasureBudget {
  constructor() {
    this.left_1 = 400000;
  }
  get_isSpent_ziid8l_k$() {
    return this.left_1 < 0;
  }
  spend_w6o5i_k$(amount) {
    if (!this.get_isSpent_ziid8l_k$())
      this.left_1 = this.left_1 - amount | 0;
    return !this.get_isSpent_ziid8l_k$();
  }
  refill_54mr1i_k$() {
    this.left_1 = 400000;
  }
}
class View {
  constructor(budget, layOut) {
    this.budget_1 = budget;
    this.layOut_1 = layOut;
  }
  measure_luen6c_k$(room) {
    var own_0 = own(this, room);
    var _destruct__k2r9zo = to(room.width_h0xe6_k$(own_0.width_1), room.height_21djpr_k$(own_0.height_1));
    var width = _destruct__k2r9zo.component1_7eebsc_k$();
    var height = _destruct__k2r9zo.component2_7eebsb_k$();
    return width === own_0.width_1 && height === own_0.height_1 ? own_0 : holding(width, height, listOf(new Placed(own_0, (width - own_0.width_1) / 2, (height - own_0.height_1) / 2)));
  }
  wrapped_5ifyjw_k$(around) {
    return new View(this.budget_1, View$wrapped$lambda(around, this));
  }
  drawnBy_7j0j77_k$(effect) {
    return this.wrapped_5ifyjw_k$(View$drawnBy$lambda(effect));
  }
  padded_qxywwl_k$(start, top, end, bottom, isRightToLeft) {
    return this.wrapped_5ifyjw_k$(View$padded$lambda(start, end, top, bottom, isRightToLeft));
  }
  padded$default_8hpv9b_k$(start, top, end, bottom, isRightToLeft, $super) {
    isRightToLeft = isRightToLeft === VOID ? false : isRightToLeft;
    return $super === VOID ? this.padded_qxywwl_k$(start, top, end, bottom, isRightToLeft) : $super.padded_qxywwl_k$.call(this, start, top, end, bottom, isRightToLeft);
  }
  drawIn_w6ctnu_k$(pass, box) {
    var a = get_width(box);
    var tmp = Math.max(a, 0.0);
    var a_0 = get_height(box);
    var tmp$ret$1 = Math.max(a_0, 0.0);
    var it = this.measure_luen6c_k$(new Constraints(VOID, tmp, VOID, tmp$ret$1));
    it.draw_1(pass, get_centerX(box) - it.width_1 / 2, get_centerY(box) - it.height_1 / 2);
    return Unit_instance;
  }
}
class ViewBuilder {
  constructor(request, services) {
    this.request_1 = request;
    this.services_1 = services;
    this.modifiers_1 = new Modifiers(this.request_1, this.services_1);
  }
  part_judjio_k$(node, path, above, steps, sign, layers_0) {
    if ((layers_0 + steps.get_size_woubt6_k$() | 0) > 64) {
      return new Part(new View(this.services_1.budget_1, ViewBuilder$part$lambda));
    }
    var _destruct__k2r9zo = to(node.props_1, above.inside$default_p7zug9_k$(node));
    var props = _destruct__k2r9zo.component1_7eebsc_k$();
    var inside = _destruct__k2r9zo.component2_7eebsb_k$();
    var isRightToLeft = inside.isRightToLeft_1;
    var tmp0_elvis_lhs = get_label(node);
    var tmp;
    if (tmp0_elvis_lhs == null) {
      var tmp1_safe_receiver = get_string(props.get_6bo4tg_k$('contentDescription'));
      var tmp_0;
      if (tmp1_safe_receiver == null) {
        tmp_0 = null;
      } else {
        var tmp_1;
        if (!isBlank(tmp1_safe_receiver)) {
          tmp_1 = tmp1_safe_receiver;
        } else {
          tmp_1 = null;
        }
        tmp_0 = tmp_1;
      }
      var tmp2_safe_receiver = tmp_0;
      tmp = tmp2_safe_receiver == null ? null : bounded(tmp2_safe_receiver);
    } else {
      tmp = tmp0_elvis_lhs;
    }
    var label = tmp;
    var tmp_2;
    switch (node.type_1) {
      case 'Row':
        var tmp_3 = Companion_instance_21.of_ml0nxs_k$(props.get_6bo4tg_k$('horizontalArrangement'));
        var tmp4_safe_receiver = Companion_getInstance_27().of_ml0nxs_k$(props.get_6bo4tg_k$('verticalAlignment'));
        var tmp5_elvis_lhs = tmp4_safe_receiver == null ? null : tmp4_safe_receiver.y_1;
        tmp_2 = stack_0(this.services_1, true, tmp_3, tmp5_elvis_lhs == null ? 0.0 : tmp5_elvis_lhs, isRightToLeft, part$children(inside, node, path, this, layers_0, steps));
        break;
      case 'Column':
        var tmp_4 = Companion_instance_21.of_ml0nxs_k$(props.get_6bo4tg_k$('verticalArrangement'));
        var tmp6_safe_receiver = Companion_getInstance_27().of_ml0nxs_k$(props.get_6bo4tg_k$('horizontalAlignment'));
        var tmp7_elvis_lhs = tmp6_safe_receiver == null ? null : tmp6_safe_receiver.x_1;
        tmp_2 = stack_0(this.services_1, false, tmp_4, tmp7_elvis_lhs == null ? 0.0 : tmp7_elvis_lhs, isRightToLeft, part$children(inside, node, path, this, layers_0, steps));
        break;
      case 'Text':
        tmp_2 = text_0(this, node, path, inside, label, sign);
        break;
      case 'Chronometer':
        tmp_2 = timer(this, node, inside, label);
        break;
      case 'TextClock':
        tmp_2 = clock(this, node, inside, label);
        break;
      case 'Icon':
        var tmp_5 = get_string(props.get_6bo4tg_k$('name'));
        var tmp_6 = isOn(props, 'bold');
        var tmp8_elvis_lhs = inside.color_98f464_k$(props.get_6bo4tg_k$('tint'));
        tmp_2 = icon(this.services_1, tmp_5, tmp_6, get_paint(tmp8_elvis_lhs == null ? inside.get_ink_18j3ib_k$() : tmp8_elvis_lhs), isRightToLeft, label);
        break;
      case 'Image':
        tmp_2 = image(this, node, inside, label);
        break;
      case 'Canvas':
        tmp_2 = canvas(this.services_1, props, inside);
        break;
      case 'Painting':
        tmp_2 = painting(this.services_1, props);
        break;
      case 'Progress':
        tmp_2 = progress(this.services_1, props, inside, label, this.request_1.nowEpochMillis_1);
        break;
      case 'Dots':
        tmp_2 = dots(this.services_1, props, inside, label);
        break;
      case 'Chart':
        var tmp_7 = Companion_instance_23;
        tmp_2 = (new ChartView(tmp_7.of_upxmqd_k$(props, Inherited$named$ref(inside)), inside.paint_c7kytl_k$(props.get_6bo4tg_k$('color')), label, inside, this.services_1)).view_1;
        break;
      case 'LazyColumn':
        var tmp_8;
        if (inside.textGrowth_1 > 1 && this.request_1.lists_1.equals(ListStyle_Scrolling_getInstance())) {
          tmp_8 = !(isInterface(props, KtMap) ? props : THROW_CCE()).containsKey_aw81wo_k$('columns');
        } else {
          tmp_8 = false;
        }


        var it = new Viewport(tmp_8);
        tmp_2 = list(this.services_1, node, take(part$children(inside, node, path, this, layers_0, steps, inside.copy$default_gyqhn2_k$(VOID, VOID, VOID, VOID, VOID, VOID, VOID, it)), 100), it, inside, this.request_1);
        break;
      default:
        var tmp9_elvis_lhs = Companion_getInstance_27().of_ml0nxs_k$(props.get_6bo4tg_k$('contentAlignment'));
        tmp_2 = layers(this.services_1, tmp9_elvis_lhs == null ? Companion_getInstance_27().TopStart_1 : tmp9_elvis_lhs, isOn(props, 'propagateMinConstraints'), isRightToLeft, node.type_1 === 'Box' ? part$children(inside, node, path, this, layers_0, steps) : emptyList());
        break;
    }
    var core = tmp_2;
    var isJudged = this.request_1.settings_1.fontScale_1 > 1 && setOf_0(['Icon', 'Image', 'Canvas', 'Painting', 'Progress', 'Dots', 'Chart', 'LazyColumn']).contains_aljjnj_k$(node.type_1);
    var tmp_9;
    if (isJudged) {
      tmp_9 = core.drawnBy_7j0j77_k$(ViewBuilder$part$lambda_0(path));
    } else {
      tmp_9 = core;
    }
    return this.modifiers_1.around_kvzqyh_k$(this.services_1.watched_1(path, false, tmp_9), node, steps, path, above.inside_6w9k7g_k$(node, true), !setOf_0(['Row', 'Column', 'Box', 'Canvas', 'Painting', 'LazyColumn']).contains_aljjnj_k$(node.type_1));
  }
  part$default_zho3b_k$(node, path, above, steps, sign, layers, $super) {
    steps = steps === VOID ? node.get_steps_iyq03i_k$() : steps;
    sign = sign === VOID ? null : sign;
    layers = layers === VOID ? 0 : layers;
    return $super === VOID ? this.part_judjio_k$(node, path, above, steps, sign, layers) : $super.part_judjio_k$.call(this, node, path, above, steps, sign, layers);
  }
}
class Picture {
  constructor(request, services, textGrowth) {
    this.request_1 = request;
    this.textGrowth_1 = textGrowth;
    this.services_1 = services.forAnotherPass_b2rsx7_k$();
    this.canvas_1 = new Box(0.0, 0.0, this.request_1.canvas_1.width_1, this.request_1.canvas_1.height_1);
    var tmp = this;
    var this_0 = this.request_1.settings_1.roles_1;
    var destination = LinkedHashMap.new_kotlin_collections_LinkedHashMap_31p40q_k$(mapCapacity(this_0.get_size_woubt6_k$()));
    var _iterator__ex2g4s = this_0.get_entries_p20ztl_k$().iterator_jk1svi_k$();
    while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
      var element = _iterator__ex2g4s.next_20eer_k$();
      var tmp_0 = element.get_key_18j28a_k$();
      var argb = element.get_value_j01efc_k$();
      var tmp$ret$4 = new LightAndDark(new Fixed(Companion_getInstance_25().ofArgb_tr0i8b_k$(argb.first_1)), new Fixed(Companion_getInstance_25().ofArgb_tr0i8b_k$(argb.second_1)));
      destination.put_4fpzoq_k$(tmp_0, tmp$ret$4);
    }
    var tmp_1 = destination;
    tmp.above_1 = new Inherited(tmp_1, this.textGrowth_1, Picture$above$lambda(services, this), this.request_1.settings_1.isRightToLeft_1);
    var tmp_2 = this;
    var tmp0_safe_receiver = this.request_1.root_1;
    var tmp_3;
    if (tmp0_safe_receiver == null) {
      tmp_3 = null;
    } else {
      tmp_3 = this.above_1.inside_6w9k7g_k$(tmp0_safe_receiver, true);
    }
    var tmp1_elvis_lhs = tmp_3;
    tmp_2.inside_1 = tmp1_elvis_lhs == null ? this.above_1 : tmp1_elvis_lhs;
    var tmp_4 = this;
    var tmp0_safe_receiver_0 = this.request_1.root_1;
    var tmp1_safe_receiver = tmp0_safe_receiver_0 == null ? null : tmp0_safe_receiver_0.get_steps_iyq03i_k$();
    var tmp_5;
    if (tmp1_safe_receiver == null) {
      tmp_5 = null;
    } else {
      var tmp$ret$8;
      $l$block: {
        var _iterator__ex2g4s_0 = tmp1_safe_receiver.iterator_jk1svi_k$();
        while (_iterator__ex2g4s_0.hasNext_bitz1p_k$()) {
          var element_0 = _iterator__ex2g4s_0.next_20eer_k$();
          if (!(get_name(element_0) === 'fill') && !(get_name(element_0) === 'semantics')) {
            tmp$ret$8 = element_0;
            break $l$block;
          }
        }
        tmp$ret$8 = null;
      }
      tmp_5 = tmp$ret$8;
    }
    var tmp2_safe_receiver = tmp_5;
    var tmp_6;
    if (tmp2_safe_receiver == null) {
      tmp_6 = null;
    } else {
      var tmp_7;
      if (get_name(tmp2_safe_receiver) === 'background' && listOf_0([Companion_getInstance_29().Rectangle_1, Concentric_instance]).contains_aljjnj_k$(Companion_getInstance_29().of_r5qjd7_k$(getOrNull_1(tmp2_safe_receiver, 2), false))) {
        tmp_7 = tmp2_safe_receiver;
      } else {
        tmp_7 = null;
      }
      tmp_6 = tmp_7;
    }
    tmp_4.ground_1 = tmp_6;
    var tmp_8 = this;
    var tmp0_safe_receiver_1 = this.request_1.root_1;
    var tmp1_safe_receiver_0 = tmp0_safe_receiver_1 == null ? null : tmp0_safe_receiver_1.get_steps_iyq03i_k$();
    var tmp_9;
    if (tmp1_safe_receiver_0 == null) {
      tmp_9 = null;
    } else {
      var yielding = false;
      var list = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
      var _iterator__ex2g4s_1 = tmp1_safe_receiver_0.iterator_jk1svi_k$();
      while (_iterator__ex2g4s_1.hasNext_bitz1p_k$()) {
        var item = _iterator__ex2g4s_1.next_20eer_k$();
        if (yielding) {
          list.add_utx5q5_k$(item);
        } else {
          if (!!(item === this.ground_1)) {
            list.add_utx5q5_k$(item);
            yielding = true;
          }
        }
      }
      tmp_9 = list;
    }
    var tmp2_safe_receiver_0 = tmp_9;
    var tmp3_safe_receiver = tmp2_safe_receiver_0 == null ? null : getOrNull_1(tmp2_safe_receiver_0, 1);
    var tmp_10;
    if (tmp3_safe_receiver == null) {
      tmp_10 = null;
    } else {
      var tmp_11;
      if (get_name(tmp3_safe_receiver) === 'clip' && equals(Companion_getInstance_29().of_r5qjd7_k$(getOrNull_1(tmp3_safe_receiver, 1), false), Concentric_instance)) {
        tmp_11 = tmp3_safe_receiver;
      } else {
        tmp_11 = null;
      }
      tmp_10 = tmp_11;
    }
    tmp_8.edgeClip_1 = tmp_10;
    var tmp_12 = this;
    var tmp_13;
    var tmp0_safe_receiver_2 = this.request_1.notice_1;
    if (equals(tmp0_safe_receiver_2 == null ? null : tmp0_safe_receiver_2.room_1, Room_SmallerPicture_getInstance())) {
      tmp_13 = this.request_1.canvas_1.get_aboveOffer_at5phk_k$();
    } else {
      tmp_13 = this.request_1.canvas_1;
    }
    tmp_12.forContent_1 = tmp_13;
    this.zoom_1 = this.request_1.canvas_1.get_zoom_woywws_k$();
    var tmp_14 = this;
    var tmp_15 = this.forContent_1.height_1;
    var tmp_16;
    var tmp0_safe_receiver_3 = this.request_1.notice_1;
    if (equals(tmp0_safe_receiver_3 == null ? null : tmp0_safe_receiver_3.room_1, Room_Strip_getInstance())) {
      tmp_16 = 0.0 * this.zoom_1;
    } else {
      tmp_16 = 0.0;
    }
    tmp_14.room_1 = tmp_15 - tmp_16;
    this.scale_1 = this.forContent_1.scale_1;
    var tmp_17 = this;
    var tmp_18 = listOf(this.scale_1);
    var this_1 = get_scaleSteps();
    var destination_0 = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(this_1, 10));
    var _iterator__ex2g4s_2 = this_1.iterator_jk1svi_k$();
    while (_iterator__ex2g4s_2.hasNext_bitz1p_k$()) {
      var item_0 = _iterator__ex2g4s_2.next_20eer_k$();
      var tmp$ret$18 = item_0 * this.zoom_1;
      destination_0.add_utx5q5_k$(tmp$ret$18);
    }
    var destination_1 = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
    var _iterator__ex2g4s_3 = destination_0.iterator_jk1svi_k$();
    while (_iterator__ex2g4s_3.hasNext_bitz1p_k$()) {
      var element_1 = _iterator__ex2g4s_3.next_20eer_k$();
      if (element_1 < this.scale_1) {
        destination_1.add_utx5q5_k$(element_1);
      }
    }
    tmp_17.steps_1 = plus_0(tmp_18, destination_1);
    var tmp_19 = this;
    var tmp0_safe_receiver_4 = this.request_1.root_1;
    var tmp_20;
    if (tmp0_safe_receiver_4 == null) {
      tmp_20 = null;
    } else {
      var tmp_21 = new ViewBuilder(this.request_1, this.services_1);
      var tmp_22 = emptyList();
      var tmp0 = tmp0_safe_receiver_4.get_steps_iyq03i_k$();
      var destination_2 = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
      var _iterator__ex2g4s_4 = tmp0.iterator_jk1svi_k$();
      while (_iterator__ex2g4s_4.hasNext_bitz1p_k$()) {
        var element_2 = _iterator__ex2g4s_4.next_20eer_k$();
        if (!(element_2 === this.ground_1) && !(element_2 === this.edgeClip_1)) {
          destination_2.add_utx5q5_k$(element_2);
        }
      }
      var view = tmp_21.part$default_zho3b_k$(tmp0_safe_receiver_4, tmp_22, this.above_1, destination_2).view_1;
      var tried = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
      var tmp0_0 = this.steps_1;
      $l$block_1: {
        var tmp_23;
        if (isInterface(tmp0_0, Collection)) {
          tmp_23 = tmp0_0.isEmpty_y1axqb_k$();
        } else {
          tmp_23 = false;
        }
        if (tmp_23) {
          break $l$block_1;
        }
        var _iterator__ex2g4s_5 = tmp0_0.iterator_jk1svi_k$();
        while (_iterator__ex2g4s_5.hasNext_bitz1p_k$()) {
          var element_3 = _iterator__ex2g4s_5.next_20eer_k$();
          var tmp_24 = new Constraints();
          var tmp_25 = get_width(this.canvas_1) / element_3;
          var a = this.room_1;
          var tmp$ret$30 = Math.max(a, 0.0);
          var this_2 = view.measure_luen6c_k$(tmp_24.fixed_vby2xi_k$(tmp_25, tmp$ret$30 / element_3));
          var element_4 = to(element_3, this_2);
          tried.add_utx5q5_k$(element_4);
          if (this_2.squeezed_1 === 0) {
            break $l$block_1;
          }
        }
      }
      var tmp$ret$34;
      $l$block_2: {
        var iterator = tried.iterator_jk1svi_k$();
        if (!iterator.hasNext_bitz1p_k$())
          throw NoSuchElementException.new_kotlin_NoSuchElementException_wy3d4q_k$();
        var minElem = iterator.next_20eer_k$();
        if (!iterator.hasNext_bitz1p_k$()) {
          tmp$ret$34 = minElem;
          break $l$block_2;
        }
        var minValue = minElem.second_1.squeezed_1;
        do {
          var e = iterator.next_20eer_k$();
          var v = e.second_1.squeezed_1;
          if (compareTo(minValue, v) > 0) {
            minElem = e;
            minValue = v;
          }
        }
         while (iterator.hasNext_bitz1p_k$());
        tmp$ret$34 = minElem;
      }
      tmp_20 = tmp$ret$34;
    }
    tmp_19.fitted_1 = tmp_20;
    this.tookTooLong_1 = this.services_1.budget_1.get_isSpent_ziid8l_k$();
  }
  drawn_qnxuau_k$(scheme) {
    var fills = new ControlFills();
    var it = draw_1(this, scheme, fills);
    return fills.separate_ljo17n_k$() ? draw_1(this, scheme, fills) : it;
  }
}
class Bars {
  constructor(widthShare, radius) {
    this.widthShare_1 = widthShare;
    this.radius_1 = radius;
  }
  toString() {
    return 'Bars(widthShare=' + this.widthShare_1 + ', radius=' + this.radius_1 + ')';
  }
  hashCode() {
    var result = this.widthShare_1 == null ? 0 : getNumberHashCode(this.widthShare_1);
    result = imul_0(result, 31) + (this.radius_1 == null ? 0 : getNumberHashCode(this.radius_1)) | 0;
    return result;
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof Bars))
      return false;
    if (!equals(this.widthShare_1, other.widthShare_1))
      return false;
    if (!equals(this.radius_1, other.radius_1))
      return false;
    return true;
  }
}
class Line_0 {
  constructor(width, fillFrom, fillTo) {
    this.width_1 = width;
    this.fillFrom_1 = fillFrom;
    this.fillTo_1 = fillTo;
  }
  toString() {
    return 'Line(width=' + this.width_1 + ', fillFrom=' + this.fillFrom_1 + ', fillTo=' + this.fillTo_1 + ')';
  }
  hashCode() {
    var result = getNumberHashCode(this.width_1);
    result = imul_0(result, 31) + (this.fillFrom_1 == null ? 0 : getNumberHashCode(this.fillFrom_1)) | 0;
    result = imul_0(result, 31) + getNumberHashCode(this.fillTo_1) | 0;
    return result;
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof Line_0))
      return false;
    if (!equals(this.width_1, other.width_1))
      return false;
    if (!equals(this.fillFrom_1, other.fillFrom_1))
      return false;
    if (!equals(this.fillTo_1, other.fillTo_1))
      return false;
    return true;
  }
}
class Area {
  toString() {
    return 'Area';
  }
  hashCode() {
    return 1167660978;
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof Area))
      return false;
    return true;
  }
}
class Points {
  toString() {
    return 'Points';
  }
  hashCode() {
    return 1562537672;
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof Points))
      return false;
    return true;
  }
}
class LonePoint {
  toString() {
    return 'LonePoint';
  }
  hashCode() {
    return -804256975;
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof LonePoint))
      return false;
    return true;
  }
}
class Point_0 {
  constructor(label, x, y, value, series, color, opacity) {
    opacity = opacity === VOID ? 1.0 : opacity;
    this.label_1 = label;
    this.x_1 = x;
    this.y_1 = y;
    this.value_1 = value;
    this.series_1 = series;
    this.color_1 = color;
    this.opacity_1 = opacity;
  }
  copy_toyw0m_k$(label, x, y, value, series, color, opacity) {
    return new Point_0(label, x, y, value, series, color, opacity);
  }
  copy$default_merlq4_k$(label, x, y, value, series, color, opacity, $super) {
    label = label === VOID ? this.label_1 : label;
    x = x === VOID ? this.x_1 : x;
    y = y === VOID ? this.y_1 : y;
    value = value === VOID ? this.value_1 : value;
    series = series === VOID ? this.series_1 : series;
    color = color === VOID ? this.color_1 : color;
    opacity = opacity === VOID ? this.opacity_1 : opacity;
    return $super === VOID ? this.copy_toyw0m_k$(label, x, y, value, series, color, opacity) : $super.copy_toyw0m_k$.call(this, label, x, y, value, series, color, opacity);
  }
  toString() {
    return 'Point(label=' + this.label_1 + ', x=' + this.x_1 + ', y=' + this.y_1 + ', value=' + this.value_1 + ', series=' + this.series_1 + ', color=' + toString_0(this.color_1) + ', opacity=' + this.opacity_1 + ')';
  }
  hashCode() {
    var result = getStringHashCode(this.label_1);
    result = imul_0(result, 31) + (this.x_1 == null ? 0 : getNumberHashCode(this.x_1)) | 0;
    result = imul_0(result, 31) + getNumberHashCode(this.y_1) | 0;
    result = imul_0(result, 31) + getNumberHashCode(this.value_1) | 0;
    result = imul_0(result, 31) + (this.series_1 == null ? 0 : getStringHashCode(this.series_1)) | 0;
    result = imul_0(result, 31) + (this.color_1 == null ? 0 : hashCode_0(this.color_1)) | 0;
    result = imul_0(result, 31) + getNumberHashCode(this.opacity_1) | 0;
    return result;
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof Point_0))
      return false;
    if (!(this.label_1 === other.label_1))
      return false;
    if (!equals(this.x_1, other.x_1))
      return false;
    if (!equals(this.y_1, other.y_1))
      return false;
    if (!equals(this.value_1, other.value_1))
      return false;
    if (!(this.series_1 == other.series_1))
      return false;
    if (!equals(this.color_1, other.color_1))
      return false;
    if (!equals(this.opacity_1, other.opacity_1))
      return false;
    return true;
  }
}
class Annotation {
  constructor(point, dot, hasRule, label) {
    this.point_1 = point;
    this.dot_1 = dot;
    this.hasRule_1 = hasRule;
    this.label_1 = label;
  }
  toString() {
    return 'Annotation(point=' + this.point_1 + ', dot=' + this.dot_1 + ', hasRule=' + this.hasRule_1 + ', label=' + this.label_1 + ')';
  }
  hashCode() {
    var result = this.point_1;
    result = imul_0(result, 31) + getNumberHashCode(this.dot_1) | 0;
    result = imul_0(result, 31) + getBooleanHashCode(this.hasRule_1) | 0;
    result = imul_0(result, 31) + (this.label_1 == null ? 0 : getStringHashCode(this.label_1)) | 0;
    return result;
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof Annotation))
      return false;
    if (!(this.point_1 === other.point_1))
      return false;
    if (!equals(this.dot_1, other.dot_1))
      return false;
    if (!(this.hasRule_1 === other.hasRule_1))
      return false;
    if (!(this.label_1 == other.label_1))
      return false;
    return true;
  }
}
class Companion_23 {
  constructor() {
    this.LATER_OPACITY_1 = 0.45;
    this.MOST_POINTS_1 = 200;
    this.LONGEST_LABEL_1 = 200;
    this.LARGEST_VALUE_1 = 1.0E300;
  }
  of_upxmqd_k$(props, role) {
    var all = points(this, props.get_wei43m_k$('data'), role);
    var tmp0_safe_receiver = get_string(props.get_wei43m_k$('kind'));
    var tmp;
    if (tmp0_safe_receiver == null) {
      tmp = null;
    } else {
      var tmp_0;
      if (setOf_0(['line', 'area', 'point']).contains_aljjnj_k$(tmp0_safe_receiver)) {
        tmp_0 = tmp0_safe_receiver;
      } else {
        tmp_0 = null;
      }
      tmp = tmp_0;
    }
    var tmp1_elvis_lhs = tmp;
    var kind = tmp1_elvis_lhs == null ? 'bar' : tmp1_elvis_lhs;
    var goal = _get_value__a43j40_0(this, props.get_wei43m_k$('goal'));
    var destination = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(all, 10));
    var _iterator__ex2g4s = all.iterator_jk1svi_k$();
    while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
      var item = _iterator__ex2g4s.next_20eer_k$();
      var tmp$ret$4 = item.y_1;
      destination.add_utx5q5_k$(tmp$ret$4);
    }
    var ys = destination;
    var tmp_1;
    if (!all.isEmpty_y1axqb_k$()) {
      var tmp$ret$6;
      $l$block_0: {
        var tmp_2;
        if (isInterface(ys, Collection)) {
          tmp_2 = ys.isEmpty_y1axqb_k$();
        } else {
          tmp_2 = false;
        }
        if (tmp_2) {
          tmp$ret$6 = true;
          break $l$block_0;
        }
        var _iterator__ex2g4s_0 = ys.iterator_jk1svi_k$();
        while (_iterator__ex2g4s_0.hasNext_bitz1p_k$()) {
          var element = _iterator__ex2g4s_0.next_20eer_k$();
          if (!(element === 0.0)) {
            tmp$ret$6 = false;
            break $l$block_0;
          }
        }
        tmp$ret$6 = true;
      }
      tmp_1 = tmp$ret$6;
    } else {
      tmp_1 = false;
    }
    var isAllZero = tmp_1;
    var tmp_3;
    var tmp$ret$8;
    $l$block_2: {
      var tmp_4;
      if (isInterface(all, Collection)) {
        tmp_4 = all.isEmpty_y1axqb_k$();
      } else {
        tmp_4 = false;
      }
      if (tmp_4) {
        tmp$ret$8 = false;
        break $l$block_2;
      }
      var _iterator__ex2g4s_1 = all.iterator_jk1svi_k$();
      while (_iterator__ex2g4s_1.hasNext_bitz1p_k$()) {
        var element_0 = _iterator__ex2g4s_1.next_20eer_k$();
        if (!(element_0.series_1 == null)) {
          tmp$ret$8 = true;
          break $l$block_2;
        }
      }
      tmp$ret$8 = false;
    }
    if (tmp$ret$8) {
      var destination_0 = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(all, 10));
      var _iterator__ex2g4s_2 = all.iterator_jk1svi_k$();
      while (_iterator__ex2g4s_2.hasNext_bitz1p_k$()) {
        var item_0 = _iterator__ex2g4s_2.next_20eer_k$();
        var tmp0_elvis_lhs = item_0.series_1;
        var tmp$ret$12 = tmp0_elvis_lhs == null ? '' : tmp0_elvis_lhs;
        destination_0.add_utx5q5_k$(tmp$ret$12);
      }
      tmp_3 = distinct(destination_0);
    } else {
      tmp_3 = emptyList();
    }
    var series = tmp_3;
    var tmp_5;
    if (series.isEmpty_y1axqb_k$() || kind === 'line' || kind === 'point') {
      var tmp_6 = kind === 'bar';
      var tmp2_safe_receiver = get_array(props.get_wei43m_k$('domain'));
      var tmp_7;
      if (tmp2_safe_receiver == null) {
        tmp_7 = null;
      } else {
        var destination_1 = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
        var _iterator__ex2g4s_3 = tmp2_safe_receiver.iterator_jk1svi_k$();
        while (_iterator__ex2g4s_3.hasNext_bitz1p_k$()) {
          var element_1 = _iterator__ex2g4s_3.next_20eer_k$();
          var tmp0_safe_receiver_0 = _get_value__a43j40_0(Companion_instance_23, element_1);
          if (tmp0_safe_receiver_0 == null)
            null;
          else {
            destination_1.add_utx5q5_k$(tmp0_safe_receiver_0);
          }
        }
        tmp_7 = destination_1;
      }
      tmp_5 = scale(this, tmp_6, ys, tmp_7, goal);
    } else {
      tmp_5 = null;
    }
    var yDomain = tmp_5;
    var tmp_8 = all.get_size_woubt6_k$() === 1;
    var tmp$ret$21 = !series.isEmpty_y1axqb_k$();
    var marks_0 = marks(this, kind, props, tmp_8, tmp$ret$21);
    var tmp3_elvis_lhs = get_array(props.get_wei43m_k$('highlight'));
    var tmp0 = take(tmp3_elvis_lhs == null ? listOfNotNull_0(props.get_wei43m_k$('highlight')) : tmp3_elvis_lhs, 200);
    var destination_2 = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
    var _iterator__ex2g4s_4 = tmp0.iterator_jk1svi_k$();
    while (_iterator__ex2g4s_4.hasNext_bitz1p_k$()) {
      var element_2 = _iterator__ex2g4s_4.next_20eer_k$();
      var tmp0_safe_receiver_1 = index(Companion_instance_23, element_2, all);
      if (tmp0_safe_receiver_1 == null)
        null;
      else {
        destination_2.add_utx5q5_k$(tmp0_safe_receiver_1);
      }
    }
    var highlight = toSet_0(destination_2);
    var split = series.isEmpty_y1axqb_k$() ? index(this, props.get_wei43m_k$('split'), all) : null;
    var destination_3 = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(all, 10));
    var index_0 = 0;
    var _iterator__ex2g4s_5 = all.iterator_jk1svi_k$();
    while (_iterator__ex2g4s_5.hasNext_bitz1p_k$()) {
      var item_1 = _iterator__ex2g4s_5.next_20eer_k$();
      var _unary__edvuaz = index_0;
      index_0 = _unary__edvuaz + 1 | 0;
      var index_1 = checkIndexOverflow(_unary__edvuaz);
      var later = !(split == null) && index_1 > split ? 0.45 : 1.0;
      var tmp$ret$31 = item_1.copy$default_merlq4_k$(VOID, VOID, yDomain == null ? item_1.y_1 : isAllZero && kind === 'bar' && yDomain.contains_3tkdvy_k$(0.0) ? 0.03 * (yDomain.get_endInclusive_r07xpi_k$() - yDomain.get_start_iypx6h_k$()) : coerceIn_2(item_1.y_1, yDomain), VOID, VOID, VOID, (isAllZero ? 0.3 : 1.0) * later * (highlight.isEmpty_y1axqb_k$() || highlight.contains_aljjnj_k$(index_1) ? 1.0 : 0.35));
      destination_3.add_utx5q5_k$(tmp$ret$31);
    }
    var drawn = destination_3;
    var tmp_9 = !(get_bool(props.get_wei43m_k$('smooth')) === false);
    var tmp_10;
    if (yDomain == null) {
      tmp_10 = null;
    } else {
      tmp_10 = coerceIn_2(0.0, yDomain);
    }
    var tmp5_elvis_lhs = tmp_10;
    var tmp_11 = tmp5_elvis_lhs == null ? 0.0 : tmp5_elvis_lhs;
    var tmp_12;
    if (goal == null) {
      tmp_12 = null;
    } else {
      var tmp_13;
      if (yDomain == null || yDomain.contains_3tkdvy_k$(goal)) {
        tmp_13 = goal;
      } else {
        tmp_13 = null;
      }
      tmp_12 = tmp_13;
    }
    var tmp_14 = tmp_12;
    var tmp7_safe_receiver = get_fields(props.get_wei43m_k$('mark'));
    var tmp_15;
    if (tmp7_safe_receiver == null) {
      tmp_15 = null;
    } else {
      tmp_15 = annotation(Companion_instance_23, tmp7_safe_receiver, drawn);
    }
    var tmp_16 = tmp_15;
    var tmp_17;
    if (!series.isEmpty_y1axqb_k$()) {
      tmp_17 = isOn(props, 'legend');
    } else {
      tmp_17 = false;
    }
    return new ChartSpec(drawn, marks_0, tmp_9, series, yDomain, tmp_11, tmp_14, split, tmp_16, tmp_17, !(get_bool(props.get_wei43m_k$('xAxis')) === false), !(get_bool(props.get_wei43m_k$('yAxis')) === false) && (!isAllZero || !(goal == null)), Companion_instance_26.of_s3dezg_k$(props.get_wei43m_k$('axisColor'), role));
  }
}
class ChartSpec {
  constructor(points, marks, isSmooth, series, yDomain, baseline, goal, split, annotation, showsLegend, showsXAxis, showsYAxis, axisColor) {
    this.points_1 = points;
    this.marks_1 = marks;
    this.isSmooth_1 = isSmooth;
    this.series_1 = series;
    this.yDomain_1 = yDomain;
    this.baseline_1 = baseline;
    this.goal_1 = goal;
    this.split_1 = split;
    this.annotation_1 = annotation;
    this.showsLegend_1 = showsLegend;
    this.showsXAxis_1 = showsXAxis;
    this.showsYAxis_1 = showsYAxis;
    this.axisColor_1 = axisColor;
  }
  get_hasSeries_3s6xoo_k$() {
    return !this.series_1.isEmpty_y1axqb_k$();
  }
  toString() {
    return 'ChartSpec(points=' + toString_1(this.points_1) + ', marks=' + toString_1(this.marks_1) + ', isSmooth=' + this.isSmooth_1 + ', series=' + toString_1(this.series_1) + ', yDomain=' + toString_0(this.yDomain_1) + ', baseline=' + this.baseline_1 + ', goal=' + this.goal_1 + ', split=' + this.split_1 + ', annotation=' + toString_0(this.annotation_1) + ', showsLegend=' + this.showsLegend_1 + ', showsXAxis=' + this.showsXAxis_1 + ', showsYAxis=' + this.showsYAxis_1 + ', axisColor=' + toString_0(this.axisColor_1) + ')';
  }
  hashCode() {
    var result = hashCode_0(this.points_1);
    result = imul_0(result, 31) + hashCode_0(this.marks_1) | 0;
    result = imul_0(result, 31) + getBooleanHashCode(this.isSmooth_1) | 0;
    result = imul_0(result, 31) + hashCode_0(this.series_1) | 0;
    result = imul_0(result, 31) + (this.yDomain_1 == null ? 0 : hashCode_0(this.yDomain_1)) | 0;
    result = imul_0(result, 31) + getNumberHashCode(this.baseline_1) | 0;
    result = imul_0(result, 31) + (this.goal_1 == null ? 0 : getNumberHashCode(this.goal_1)) | 0;
    result = imul_0(result, 31) + (this.split_1 == null ? 0 : this.split_1) | 0;
    result = imul_0(result, 31) + (this.annotation_1 == null ? 0 : this.annotation_1.hashCode()) | 0;
    result = imul_0(result, 31) + getBooleanHashCode(this.showsLegend_1) | 0;
    result = imul_0(result, 31) + getBooleanHashCode(this.showsXAxis_1) | 0;
    result = imul_0(result, 31) + getBooleanHashCode(this.showsYAxis_1) | 0;
    result = imul_0(result, 31) + (this.axisColor_1 == null ? 0 : hashCode_0(this.axisColor_1)) | 0;
    return result;
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof ChartSpec))
      return false;
    if (!equals(this.points_1, other.points_1))
      return false;
    if (!equals(this.marks_1, other.marks_1))
      return false;
    if (!(this.isSmooth_1 === other.isSmooth_1))
      return false;
    if (!equals(this.series_1, other.series_1))
      return false;
    if (!equals(this.yDomain_1, other.yDomain_1))
      return false;
    if (!equals(this.baseline_1, other.baseline_1))
      return false;
    if (!equals(this.goal_1, other.goal_1))
      return false;
    if (!(this.split_1 == other.split_1))
      return false;
    if (!equals(this.annotation_1, other.annotation_1))
      return false;
    if (!(this.showsLegend_1 === other.showsLegend_1))
      return false;
    if (!(this.showsXAxis_1 === other.showsXAxis_1))
      return false;
    if (!(this.showsYAxis_1 === other.showsYAxis_1))
      return false;
    if (!equals(this.axisColor_1, other.axisColor_1))
      return false;
    return true;
  }
}
class Blank {
  toString() {
    return 'Blank';
  }
  hashCode() {
    return -575342732;
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof Blank))
      return false;
    return true;
  }
}
class Empty {
  toString() {
    return 'Empty';
  }
  hashCode() {
    return -572527763;
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof Empty))
      return false;
    return true;
  }
}
class Strength {
  constructor(fraction) {
    this.fraction_1 = fraction;
  }
  toString() {
    return 'Strength(fraction=' + this.fraction_1 + ')';
  }
  hashCode() {
    return getNumberHashCode(this.fraction_1);
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof Strength))
      return false;
    if (!equals(this.fraction_1, other.fraction_1))
      return false;
    return true;
  }
}
class Colored {
  constructor(color) {
    this.color_1 = color;
  }
  toString() {
    return 'Colored(color=' + toString_1(this.color_1) + ')';
  }
  hashCode() {
    return hashCode_0(this.color_1);
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof Colored))
      return false;
    if (!equals(this.color_1, other.color_1))
      return false;
    return true;
  }
}
class Companion_24 {
  constructor() {
    this.MOST_MARKS_1 = 2000;
  }
  of_upxmqd_k$(props, role) {
    var tmp0_elvis_lhs = get_array(props.get_wei43m_k$('data'));
    var tmp$ret$0 = tmp0_elvis_lhs == null ? emptyList() : tmp0_elvis_lhs;
    var this_0 = take(tmp$ret$0, 2000);
    var destination = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(this_0, 10));
    var _iterator__ex2g4s = this_0.iterator_jk1svi_k$();
    while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
      var item = _iterator__ex2g4s.next_20eer_k$();
      var tmp0_elvis_lhs_0 = get_finite(item);
      var tmp;
      if (tmp0_elvis_lhs_0 == null) {
        var tmp1_safe_receiver = get_bool(item);
        var tmp_0;
        if (tmp1_safe_receiver == null) {
          tmp_0 = null;
        } else {
          tmp_0 = tmp1_safe_receiver ? 1.0 : 0.0;
        }
        tmp = tmp_0;
      } else {
        tmp = tmp0_elvis_lhs_0;
      }
      var fraction = tmp;
      var tmp_1;
      if (!(fraction == null)) {
        var tmp_2;
        if (fraction > 0) {
          var tmp$ret$6 = Math.min(fraction, 1.0);
          tmp_2 = new Strength(tmp$ret$6);
        } else {
          tmp_2 = Empty_instance;
        }
        tmp_1 = tmp_2;
      } else if (equals(item, JsonNull_getInstance())) {
        tmp_1 = Blank_instance;
      } else {
        var tmp2_safe_receiver = Companion_instance_26.of_s3dezg_k$(item, role);
        var tmp_3;
        if (tmp2_safe_receiver == null) {
          tmp_3 = null;
        } else {
          tmp_3 = new Colored(tmp2_safe_receiver);
        }
        var tmp3_elvis_lhs = tmp_3;
        tmp_1 = tmp3_elvis_lhs == null ? new Strength(1.0) : tmp3_elvis_lhs;
      }
      var tmp$ret$3 = tmp_1;
      destination.add_utx5q5_k$(tmp$ret$3);
    }
    var marks = destination;
    var columns = get_int(props.get_wei43m_k$('columns'));
    var rows = get_int(props.get_wei43m_k$('rows'));
    var fillsColumns = columns == null && !(rows == null);
    var tmp1_elvis_lhs = columns == null ? rows : columns;
    var line = coerceIn_0(tmp1_elvis_lhs == null ? 7 : tmp1_elvis_lhs, 1, 100);
    var a = marks.get_size_woubt6_k$();
    var lines = ((Math.max(a, 1) + line | 0) - 1 | 0) / line | 0;
    var tmp_4 = fillsColumns ? lines : line;
    var tmp_5 = fillsColumns ? line : lines;
    var tmp2_elvis_lhs = length_0(props, 'gap');
    var tmp_6 = coerceIn(tmp2_elvis_lhs == null ? 0.25 : tmp2_elvis_lhs, 0.0, 2.0);
    var tmp3_elvis_lhs_0 = named_1(props, 'shape', mapOf_0([to('square', 0.0), to('rounded', 0.28)]));
    var tmp_7 = tmp3_elvis_lhs_0 == null ? 0.5 : tmp3_elvis_lhs_0;
    var tmp_8 = Companion_instance_26.of_s3dezg_k$(props.get_wei43m_k$('empty'), role);
    var this_1 = props.get_wei43m_k$('today');
    var tmp_9;
    if (!(get_number(this_1) == null)) {
      tmp_9 = this_1;
    } else {
      tmp_9 = null;
    }
    var tmp$ret$10 = tmp_9;
    var tmp4_safe_receiver = get_int(tmp$ret$10);
    var tmp_10;
    if (tmp4_safe_receiver == null) {
      tmp_10 = null;
    } else {
      tmp_10 = tmp4_safe_receiver < 0 ? marks.get_size_woubt6_k$() + tmp4_safe_receiver | 0 : tmp4_safe_receiver;
    }
    return new DotsSpec(marks, tmp_4, tmp_5, fillsColumns, tmp_6, tmp_7, tmp_8, tmp_10);
  }
}
class DotsSpec {
  constructor(marks, columns, rows, fillsColumns, gap, corner, empty, today) {
    this.marks_1 = marks;
    this.columns_1 = columns;
    this.rows_1 = rows;
    this.fillsColumns_1 = fillsColumns;
    this.gap_1 = gap;
    this.corner_1 = corner;
    this.empty_1 = empty;
    this.today_1 = today;
  }
  toString() {
    return 'DotsSpec(marks=' + toString_1(this.marks_1) + ', columns=' + this.columns_1 + ', rows=' + this.rows_1 + ', fillsColumns=' + this.fillsColumns_1 + ', gap=' + this.gap_1 + ', corner=' + this.corner_1 + ', empty=' + toString_0(this.empty_1) + ', today=' + this.today_1 + ')';
  }
  hashCode() {
    var result = hashCode_0(this.marks_1);
    result = imul_0(result, 31) + this.columns_1 | 0;
    result = imul_0(result, 31) + this.rows_1 | 0;
    result = imul_0(result, 31) + getBooleanHashCode(this.fillsColumns_1) | 0;
    result = imul_0(result, 31) + getNumberHashCode(this.gap_1) | 0;
    result = imul_0(result, 31) + getNumberHashCode(this.corner_1) | 0;
    result = imul_0(result, 31) + (this.empty_1 == null ? 0 : hashCode_0(this.empty_1)) | 0;
    result = imul_0(result, 31) + (this.today_1 == null ? 0 : this.today_1) | 0;
    return result;
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof DotsSpec))
      return false;
    if (!equals(this.marks_1, other.marks_1))
      return false;
    if (!(this.columns_1 === other.columns_1))
      return false;
    if (!(this.rows_1 === other.rows_1))
      return false;
    if (!(this.fillsColumns_1 === other.fillsColumns_1))
      return false;
    if (!equals(this.gap_1, other.gap_1))
      return false;
    if (!equals(this.corner_1, other.corner_1))
      return false;
    if (!equals(this.empty_1, other.empty_1))
      return false;
    if (!(this.today_1 == other.today_1))
      return false;
    return true;
  }
}
class Scheme extends Enum {}
class Companion_25 {
  constructor() {
    Companion_instance_25 = this;
    this.Black_1 = Rgba.new_com_anthropic_claude_madewidget_bitmaprenderer_tree_Rgba_rmvg_k$(0);
    this.White_1 = Rgba.new_com_anthropic_claude_madewidget_bitmaprenderer_tree_Rgba_rmvg_k$(16777215);
  }
  ofArgb_tr0i8b_k$(argb) {
    return Rgba.new_com_anthropic_claude_madewidget_bitmaprenderer_tree_Rgba_rmvg_k$(argb, (argb >>> 24 | 0) / 255.0);
  }
}
class Rgba {
  constructor(red, green, blue, alpha) {
    return new.target.new_com_anthropic_claude_madewidget_bitmaprenderer_tree_Rgba_16rx42_k$(red, green, blue, alpha);
  }
  static new_com_anthropic_claude_madewidget_bitmaprenderer_tree_Rgba_16rx42_k$(red, green, blue, alpha) {
    Companion_getInstance_25();
    alpha = alpha === VOID ? 1.0 : alpha;
    var $this = createThis(this);
    $this.red_1 = red;
    $this.green_1 = green;
    $this.blue_1 = blue;
    $this.alpha_1 = alpha;
    $this.luminance_1 = 0.2126 * linear($this, $this.red_1) + 0.7152 * linear($this, $this.green_1) + 0.0722 * linear($this, $this.blue_1);
    return $this;
  }
  static new_com_anthropic_claude_madewidget_bitmaprenderer_tree_Rgba_rmvg_k$(hex, alpha) {
    Companion_getInstance_25();
    alpha = alpha === VOID ? 1.0 : alpha;
    return this.new_com_anthropic_claude_madewidget_bitmaprenderer_tree_Rgba_16rx42_k$((hex >> 16 & 255) / 255.0, (hex >> 8 & 255) / 255.0, (hex & 255) / 255.0, alpha);
  }
  get_argb_woj09h_k$() {
    return byte(this, this.alpha_1) << 24 | byte(this, this.red_1) << 16 | byte(this, this.green_1) << 8 | byte(this, this.blue_1);
  }
  get_roundedSpec_couhlr_k$() {
    return new Fixed(Rgba.new_com_anthropic_claude_madewidget_bitmaprenderer_tree_Rgba_16rx42_k$(byte(this, this.red_1) / 255.0, byte(this, this.green_1) / 255.0, byte(this, this.blue_1) / 255.0, this.alpha_1));
  }
  faded_i2m1pa_k$(share) {
    return this.copy$default_dejjbp_k$(VOID, VOID, VOID, this.alpha_1 * share);
  }
  over_rxx5dy_k$(ground) {
    return ground.mixedWith_wpk6sf_k$(this, this.alpha_1);
  }
  mixedWith_wpk6sf_k$(other, share) {
    return Rgba.new_com_anthropic_claude_madewidget_bitmaprenderer_tree_Rgba_16rx42_k$(this.red_1 + (other.red_1 - this.red_1) * share, this.green_1 + (other.green_1 - this.green_1) * share, this.blue_1 + (other.blue_1 - this.blue_1) * share);
  }
  ratioTo_2pdqic_k$(other) {
    var tmp0 = this.luminance_1;
    var b = other.luminance_1;
    var tmp = Math.max(tmp0, b) + 0.05;
    var tmp0_0 = this.luminance_1;
    var b_0 = other.luminance_1;
    return tmp / (Math.min(tmp0_0, b_0) + 0.05);
  }
  leastRatioOn_j9hwyh_k$(grounds) {
    var tmp$ret$0;
    $l$block: {
      var iterator = grounds.iterator_jk1svi_k$();
      if (!iterator.hasNext_bitz1p_k$()) {
        tmp$ret$0 = null;
        break $l$block;
      }
      var it = iterator.next_20eer_k$();
      var minValue = this.over_rxx5dy_k$(it).ratioTo_2pdqic_k$(it);
      while (iterator.hasNext_bitz1p_k$()) {
        var it_0 = iterator.next_20eer_k$();
        var v = this.over_rxx5dy_k$(it_0).ratioTo_2pdqic_k$(it_0);
        var a = minValue;
        minValue = Math.min(a, v);
      }
      tmp$ret$0 = minValue;
    }
    var tmp0_elvis_lhs = tmp$ret$0;
    return tmp0_elvis_lhs == null ? Infinity : tmp0_elvis_lhs;
  }
  distanceTo_v7rnre_k$(other) {
    var x = this.red_1 - other.red_1;
    var tmp0 = Math.abs(x);
    var x_0 = this.green_1 - other.green_1;
    var tmp2 = Math.abs(x_0);
    var x_1 = this.blue_1 - other.blue_1;
    var c = Math.abs(x_1);
    return Math.max(tmp0, tmp2, c);
  }
  copy_afmpo5_k$(red, green, blue, alpha) {
    return Rgba.new_com_anthropic_claude_madewidget_bitmaprenderer_tree_Rgba_16rx42_k$(red, green, blue, alpha);
  }
  copy$default_dejjbp_k$(red, green, blue, alpha, $super) {
    red = red === VOID ? this.red_1 : red;
    green = green === VOID ? this.green_1 : green;
    blue = blue === VOID ? this.blue_1 : blue;
    alpha = alpha === VOID ? this.alpha_1 : alpha;
    return $super === VOID ? this.copy_afmpo5_k$(red, green, blue, alpha) : $super.copy_afmpo5_k$.call(this, red, green, blue, alpha);
  }
  toString() {
    return 'Rgba(red=' + this.red_1 + ', green=' + this.green_1 + ', blue=' + this.blue_1 + ', alpha=' + this.alpha_1 + ')';
  }
  hashCode() {
    var result = getNumberHashCode(this.red_1);
    result = imul_0(result, 31) + getNumberHashCode(this.green_1) | 0;
    result = imul_0(result, 31) + getNumberHashCode(this.blue_1) | 0;
    result = imul_0(result, 31) + getNumberHashCode(this.alpha_1) | 0;
    return result;
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof Rgba))
      return false;
    if (!equals(this.red_1, other.red_1))
      return false;
    if (!equals(this.green_1, other.green_1))
      return false;
    if (!equals(this.blue_1, other.blue_1))
      return false;
    if (!equals(this.alpha_1, other.alpha_1))
      return false;
    return true;
  }
}
class ColorSpec {}
function resolved(scheme) {
  var tmp;
  if (this instanceof Fixed) {
    tmp = this.color_1;
  } else {
    if (this instanceof LightAndDark) {
      tmp = (scheme.equals(Scheme_Dark_getInstance()) ? this.dark_1 : this.light_1).resolved_vh8dcc_k$(scheme);
    } else {
      if (this instanceof Faded) {
        var it = this.base_1.resolved_vh8dcc_k$(scheme);
        tmp = this.multiplies_1 ? it.faded_i2m1pa_k$(this.opacity_1) : it.copy$default_dejjbp_k$(VOID, VOID, VOID, this.opacity_1);
      } else {
        noWhenBranchMatchedException();
      }
    }
  }
  return tmp;
}
function faded(opacity) {
  return new Faded(this, opacity, true);
}
class Fixed {
  constructor(color) {
    this.color_1 = color;
  }
  toString() {
    return 'Fixed(color=' + this.color_1.toString() + ')';
  }
  hashCode() {
    return this.color_1.hashCode();
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof Fixed))
      return false;
    if (!this.color_1.equals(other.color_1))
      return false;
    return true;
  }
}
class LightAndDark {
  constructor(light, dark) {
    this.light_1 = light;
    this.dark_1 = dark;
  }
  toString() {
    return 'LightAndDark(light=' + toString_1(this.light_1) + ', dark=' + toString_1(this.dark_1) + ')';
  }
  hashCode() {
    var result = hashCode_0(this.light_1);
    result = imul_0(result, 31) + hashCode_0(this.dark_1) | 0;
    return result;
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof LightAndDark))
      return false;
    if (!equals(this.light_1, other.light_1))
      return false;
    if (!equals(this.dark_1, other.dark_1))
      return false;
    return true;
  }
}
class Faded {
  constructor(base, opacity, multiplies) {
    this.base_1 = base;
    this.opacity_1 = opacity;
    this.multiplies_1 = multiplies;
  }
  toString() {
    return 'Faded(base=' + toString_1(this.base_1) + ', opacity=' + this.opacity_1 + ', multiplies=' + this.multiplies_1 + ')';
  }
  hashCode() {
    var result = hashCode_0(this.base_1);
    result = imul_0(result, 31) + getNumberHashCode(this.opacity_1) | 0;
    result = imul_0(result, 31) + getBooleanHashCode(this.multiplies_1) | 0;
    return result;
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof Faded))
      return false;
    if (!equals(this.base_1, other.base_1))
      return false;
    if (!equals(this.opacity_1, other.opacity_1))
      return false;
    if (!(this.multiplies_1 === other.multiplies_1))
      return false;
    return true;
  }
}
class Companion_26 {
  of_s3dezg_k$(value, role) {
    var tmp0_elvis_lhs = get_fields(value);
    var tmp;
    if (tmp0_elvis_lhs == null) {
      var tmp1_safe_receiver = get_string(value);
      var tmp_0;
      if (tmp1_safe_receiver == null) {
        tmp_0 = null;
      } else {
        var tmp_1;
        if (startsWith(tmp1_safe_receiver, '#')) {
          var tmp0_safe_receiver = hex(Companion_instance_26, drop_0(tmp1_safe_receiver, 1));
          var tmp_2;
          if (tmp0_safe_receiver == null) {
            tmp_2 = null;
          } else {
            tmp_2 = new Fixed(tmp0_safe_receiver);
          }
          tmp_1 = tmp_2;
        } else {
          tmp_1 = role(tmp1_safe_receiver);
        }
        tmp_0 = tmp_1;
      }
      return tmp_0;
    } else {
      tmp = tmp0_elvis_lhs;
    }
    var fields = tmp;
    var light = this.of_s3dezg_k$(fields.get_wei43m_k$('light'), role);
    var dark = this.of_s3dezg_k$(fields.get_wei43m_k$('dark'), role);
    var tmp_3;
    if (!(light == null) && !(dark == null)) {
      tmp_3 = new LightAndDark(light, dark);
    } else {
      var tmp2_safe_receiver = this.of_s3dezg_k$(fields.get_wei43m_k$('color'), role);
      var tmp_4;
      if (tmp2_safe_receiver == null) {
        tmp_4 = null;
      } else {
        var tmp0_elvis_lhs_0 = get_unitInterval(fields.get_wei43m_k$('alpha'));
        tmp_4 = new Faded(tmp2_safe_receiver, tmp0_elvis_lhs_0 == null ? 1.0 : tmp0_elvis_lhs_0, false);
      }
      tmp_3 = tmp_4;
    }
    return tmp_3;
  }
}
class sam$kotlin_Comparator$0_1 {
  constructor(function_0) {
    this.function_1 = function_0;
  }
  compare_bczr_k$(a, b) {
    return this.function_1(a, b);
  }
  compare(a, b) {
    return this.compare_bczr_k$(a, b);
  }
  getFunctionDelegate_jtodtf_k$() {
    return this.function_1;
  }
  equals(other) {
    var tmp;
    if (!(other == null) ? isInterface(other, Comparator) : false) {
      var tmp_0;
      if (!(other == null) ? isInterface(other, FunctionAdapter) : false) {
        tmp_0 = equals(this.getFunctionDelegate_jtodtf_k$(), other.getFunctionDelegate_jtodtf_k$());
      } else {
        tmp_0 = false;
      }
      tmp = tmp_0;
    } else {
      tmp = false;
    }
    return tmp;
  }
  hashCode() {
    return hashCode_0(this.getFunctionDelegate_jtodtf_k$());
  }
}
class Backdrop {
  constructor(grounds, partialLayers) {
    partialLayers = partialLayers === VOID ? emptyList() : partialLayers;
    this.grounds_1 = grounds;
    this.partialLayers_1 = partialLayers;
  }
  under_pdvzh1_k$(fills, covers) {
    var tmp;
    if (covers) {
      var tmp$ret$0;
      $l$block_0: {
        var tmp_0;
        if (isInterface(fills, Collection)) {
          tmp_0 = fills.isEmpty_y1axqb_k$();
        } else {
          tmp_0 = false;
        }
        if (tmp_0) {
          tmp$ret$0 = true;
          break $l$block_0;
        }
        var _iterator__ex2g4s = fills.iterator_jk1svi_k$();
        while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
          var element = _iterator__ex2g4s.next_20eer_k$();
          if (!(element.alpha_1 > 0.98)) {
            tmp$ret$0 = false;
            break $l$block_0;
          }
        }
        tmp$ret$0 = true;
      }
      tmp = tmp$ret$0;
    } else {
      tmp = false;
    }
    if (tmp) {
      var destination = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(fills, 10));
      var _iterator__ex2g4s_0 = fills.iterator_jk1svi_k$();
      while (_iterator__ex2g4s_0.hasNext_bitz1p_k$()) {
        var item = _iterator__ex2g4s_0.next_20eer_k$();
        var tmp$ret$4 = item.copy$default_dejjbp_k$(VOID, VOID, VOID, 1.0);
        destination.add_utx5q5_k$(tmp$ret$4);
      }
      return new Backdrop(thinned(this, destination));
    }
    var tmp0_elvis_lhs = this.grounds_1;
    var tmp_1;
    if (tmp0_elvis_lhs == null) {
      return this;
    } else {
      tmp_1 = tmp0_elvis_lhs;
    }
    var colors = composited(this, fills, tmp_1);
    return covers ? new Backdrop(colors, composited(this, fills, this.partialLayers_1)) : this.copy$default_kxnwqy_k$(VOID, thinned(this, distinct(plus_0(this.partialLayers_1, colors))));
  }
  shows_dxrqru_k$(color, ratio) {
    return this.grounds_1 == null || color.leastRatioOn_j9hwyh_k$(plus_0(this.grounds_1, this.partialLayers_1)) >= ratio;
  }
  copy_lo3uws_k$(grounds, partialLayers) {
    return new Backdrop(grounds, partialLayers);
  }
  copy$default_kxnwqy_k$(grounds, partialLayers, $super) {
    grounds = grounds === VOID ? this.grounds_1 : grounds;
    partialLayers = partialLayers === VOID ? this.partialLayers_1 : partialLayers;
    return $super === VOID ? this.copy_lo3uws_k$(grounds, partialLayers) : $super.copy_lo3uws_k$.call(this, grounds, partialLayers);
  }
  toString() {
    return 'Backdrop(grounds=' + toString_0(this.grounds_1) + ', partialLayers=' + toString_1(this.partialLayers_1) + ')';
  }
  hashCode() {
    var result = this.grounds_1 == null ? 0 : hashCode_0(this.grounds_1);
    result = imul_0(result, 31) + hashCode_0(this.partialLayers_1) | 0;
    return result;
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof Backdrop))
      return false;
    if (!equals(this.grounds_1, other.grounds_1))
      return false;
    if (!equals(this.partialLayers_1, other.partialLayers_1))
      return false;
    return true;
  }
}
class ControlFills {
  constructor() {
    var tmp = this;
    tmp.seen_1 = LinkedHashMap.new_kotlin_collections_LinkedHashMap_ga0any_k$();
    var tmp_0 = this;
    tmp_0.stronger_1 = emptyMap();
  }
  inPlaceOf_kv9jcv_k$(fill, control, behind) {
    var it = fill.over_rxx5dy_k$(behind);
    var tmp0 = this.seen_1;
    var key = to(control, behind);
    var value = tmp0.get_wei43m_k$(key);
    var tmp;
    if (value == null) {
      var answer = LinkedHashSet.new_kotlin_collections_LinkedHashSet_ahyf7j_k$();
      tmp0.put_4fpzoq_k$(key, answer);
      tmp = answer;
    } else {
      tmp = value;
    }
    tmp.add_utx5q5_k$(it);
    var tmp0_safe_receiver = this.stronger_1.get_wei43m_k$(to(control, behind));
    return tmp0_safe_receiver == null ? null : tmp0_safe_receiver.get_wei43m_k$(it);
  }
  separate_ljo17n_k$() {
    var tmp = this;
    var this_0 = this.seen_1;
    var destination = LinkedHashMap.new_kotlin_collections_LinkedHashMap_31p40q_k$(mapCapacity(this_0.get_size_woubt6_k$()));
    var _iterator__ex2g4s = this_0.get_entries_p20ztl_k$().iterator_jk1svi_k$();
    while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
      var element = _iterator__ex2g4s.next_20eer_k$();
      var tmp_0 = element.get_key_18j28a_k$();
      var group = element.get_key_18j28a_k$();
      var fills = element.get_value_j01efc_k$();
      var tmp$ret$4 = separatedFills(fills, group.second_1);
      destination.put_4fpzoq_k$(tmp_0, tmp$ret$4);
    }
    tmp.stronger_1 = destination;
    var tmp0 = this.stronger_1.get_values_ksazhn_k$();
    var tmp$ret$7;
    $l$block_0: {
      var tmp_1;
      if (isInterface(tmp0, Collection)) {
        tmp_1 = tmp0.isEmpty_y1axqb_k$();
      } else {
        tmp_1 = false;
      }
      if (tmp_1) {
        tmp$ret$7 = false;
        break $l$block_0;
      }
      var _iterator__ex2g4s_0 = tmp0.iterator_jk1svi_k$();
      while (_iterator__ex2g4s_0.hasNext_bitz1p_k$()) {
        var element_0 = _iterator__ex2g4s_0.next_20eer_k$();
        if (!element_0.isEmpty_y1axqb_k$()) {
          tmp$ret$7 = true;
          break $l$block_0;
        }
      }
      tmp$ret$7 = false;
    }
    return tmp$ret$7;
  }
}
class sam$kotlin_Comparator$0_2 {
  constructor(function_0) {
    this.function_1 = function_0;
  }
  compare_bczr_k$(a, b) {
    return this.function_1(a, b);
  }
  compare(a, b) {
    return this.compare_bczr_k$(a, b);
  }
  getFunctionDelegate_jtodtf_k$() {
    return this.function_1;
  }
  equals(other) {
    var tmp;
    if (!(other == null) ? isInterface(other, Comparator) : false) {
      var tmp_0;
      if (!(other == null) ? isInterface(other, FunctionAdapter) : false) {
        tmp_0 = equals(this.getFunctionDelegate_jtodtf_k$(), other.getFunctionDelegate_jtodtf_k$());
      } else {
        tmp_0 = false;
      }
      tmp = tmp_0;
    } else {
      tmp = false;
    }
    return tmp;
  }
  hashCode() {
    return hashCode_0(this.getFunctionDelegate_jtodtf_k$());
  }
}
class Companion_27 {
  constructor() {
    Companion_instance_27 = this;
    this.TopStart_1 = new Alignment(0.0, 0.0);
    this.Center_1 = new Alignment(0.5, 0.5);
    this.across_1 = mapOf_0([to('Start', 0.0), to('Center', 0.5), to('End', 1.0)]);
    this.down_1 = mapOf_0([to('Top', 0.0), to('Center', 0.5), to('Bottom', 1.0)]);
    var tmp = this;
    var tmp0 = this.down_1;
    var destination = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
    var _iterator__ex2g4s = tmp0.get_entries_p20ztl_k$().iterator_jk1svi_k$();
    while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
      var element = _iterator__ex2g4s.next_20eer_k$();
      var row = element.get_key_18j28a_k$();
      var y = element.get_value_j01efc_k$();
      var this_0 = Companion_getInstance_27().across_1;
      var destination_0 = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(this_0.get_size_woubt6_k$());
      var _iterator__ex2g4s_0 = this_0.get_entries_p20ztl_k$().iterator_jk1svi_k$();
      while (_iterator__ex2g4s_0.hasNext_bitz1p_k$()) {
        var item = _iterator__ex2g4s_0.next_20eer_k$();
        var column = item.get_key_18j28a_k$();
        var x = item.get_value_j01efc_k$();
        var tmp$ret$9 = to(row === column ? row : row + column, new Alignment(x, y));
        destination_0.add_utx5q5_k$(tmp$ret$9);
      }
      var list = destination_0;
      addAll(destination, list);
    }
    var tmp_0 = toMap(destination);
    var this_1 = this.across_1;
    var destination_1 = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(this_1.get_size_woubt6_k$());
    var _iterator__ex2g4s_1 = this_1.get_entries_p20ztl_k$().iterator_jk1svi_k$();
    while (_iterator__ex2g4s_1.hasNext_bitz1p_k$()) {
      var item_0 = _iterator__ex2g4s_1.next_20eer_k$();
      var name = item_0.get_key_18j28a_k$();
      var x_0 = item_0.get_value_j01efc_k$();
      var tmp$ret$15 = to(replace(name, 'Center', 'CenterHorizontally'), new Alignment(x_0, null));
      destination_1.add_utx5q5_k$(tmp$ret$15);
    }
    var tmp_1 = plus_2(tmp_0, destination_1);
    var this_2 = this.down_1;
    var destination_2 = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(this_2.get_size_woubt6_k$());
    var _iterator__ex2g4s_2 = this_2.get_entries_p20ztl_k$().iterator_jk1svi_k$();
    while (_iterator__ex2g4s_2.hasNext_bitz1p_k$()) {
      var item_1 = _iterator__ex2g4s_2.next_20eer_k$();
      var name_0 = item_1.get_key_18j28a_k$();
      var y_0 = item_1.get_value_j01efc_k$();
      var tmp$ret$21 = to(replace(name_0, 'Center', 'CenterVertically'), new Alignment(null, y_0));
      destination_2.add_utx5q5_k$(tmp$ret$21);
    }
    tmp.names_1 = plus_2(tmp_1, destination_2);
  }
  of_ml0nxs_k$(value) {
    var tmp0_safe_receiver = get_string(value);
    var tmp;
    if (tmp0_safe_receiver == null) {
      tmp = null;
    } else {
      tmp = this.names_1.get_wei43m_k$(tmp0_safe_receiver);
    }
    return tmp;
  }
}
class Alignment {
  constructor(x, y) {
    Companion_getInstance_27();
    this.x_1 = x;
    this.y_1 = y;
  }
  component1_7eebsc_k$() {
    return this.x_1;
  }
  component2_7eebsb_k$() {
    return this.y_1;
  }
  toString() {
    return 'Alignment(x=' + this.x_1 + ', y=' + this.y_1 + ')';
  }
  hashCode() {
    var result = this.x_1 == null ? 0 : getNumberHashCode(this.x_1);
    result = imul_0(result, 31) + (this.y_1 == null ? 0 : getNumberHashCode(this.y_1)) | 0;
    return result;
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof Alignment))
      return false;
    if (!equals(this.x_1, other.x_1))
      return false;
    if (!equals(this.y_1, other.y_1))
      return false;
    return true;
  }
}
class Linear_0 {
  constructor(fromX, fromY, toX, toY) {
    this.fromX_1 = fromX;
    this.fromY_1 = fromY;
    this.toX_1 = toX;
    this.toY_1 = toY;
  }
  toString() {
    return 'Linear(fromX=' + this.fromX_1 + ', fromY=' + this.fromY_1 + ', toX=' + this.toX_1 + ', toY=' + this.toY_1 + ')';
  }
  hashCode() {
    var result = getNumberHashCode(this.fromX_1);
    result = imul_0(result, 31) + getNumberHashCode(this.fromY_1) | 0;
    result = imul_0(result, 31) + (this.toX_1 == null ? 0 : getNumberHashCode(this.toX_1)) | 0;
    result = imul_0(result, 31) + (this.toY_1 == null ? 0 : getNumberHashCode(this.toY_1)) | 0;
    return result;
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof Linear_0))
      return false;
    if (!equals(this.fromX_1, other.fromX_1))
      return false;
    if (!equals(this.fromY_1, other.fromY_1))
      return false;
    if (!equals(this.toX_1, other.toX_1))
      return false;
    if (!equals(this.toY_1, other.toY_1))
      return false;
    return true;
  }
}
class Radial_0 {
  constructor(x, y, radius) {
    this.x_1 = x;
    this.y_1 = y;
    this.radius_1 = radius;
  }
  toString() {
    return 'Radial(x=' + this.x_1 + ', y=' + this.y_1 + ', radius=' + this.radius_1 + ')';
  }
  hashCode() {
    var result = this.x_1 == null ? 0 : getNumberHashCode(this.x_1);
    result = imul_0(result, 31) + (this.y_1 == null ? 0 : getNumberHashCode(this.y_1)) | 0;
    result = imul_0(result, 31) + (this.radius_1 == null ? 0 : getNumberHashCode(this.radius_1)) | 0;
    return result;
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof Radial_0))
      return false;
    if (!equals(this.x_1, other.x_1))
      return false;
    if (!equals(this.y_1, other.y_1))
      return false;
    if (!equals(this.radius_1, other.radius_1))
      return false;
    return true;
  }
}
class Sweep_0 {
  constructor(x, y) {
    this.x_1 = x;
    this.y_1 = y;
  }
  toString() {
    return 'Sweep(x=' + this.x_1 + ', y=' + this.y_1 + ')';
  }
  hashCode() {
    var result = this.x_1 == null ? 0 : getNumberHashCode(this.x_1);
    result = imul_0(result, 31) + (this.y_1 == null ? 0 : getNumberHashCode(this.y_1)) | 0;
    return result;
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof Sweep_0))
      return false;
    if (!equals(this.x_1, other.x_1))
      return false;
    if (!equals(this.y_1, other.y_1))
      return false;
    return true;
  }
}
class PaintSpec {}
function get_colors() {
  var tmp;
  if (this instanceof Plain) {
    tmp = listOf(this.color_1);
  } else {
    if (this instanceof Gradient) {
      tmp = this.stops_1;
    } else {
      if (this instanceof Mesh_0) {
        tmp = this.grid_1;
      } else {
        noWhenBranchMatchedException();
      }
    }
  }
  return tmp;
}
class Plain {
  constructor(color) {
    this.color_1 = color;
  }
  toString() {
    return 'Plain(color=' + toString_1(this.color_1) + ')';
  }
  hashCode() {
    return hashCode_0(this.color_1);
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof Plain))
      return false;
    if (!equals(this.color_1, other.color_1))
      return false;
    return true;
  }
}
class Gradient {
  constructor(kind, stops, places) {
    this.kind_1 = kind;
    this.stops_1 = stops;
    this.places_1 = places;
  }
  toString() {
    return 'Gradient(kind=' + toString_1(this.kind_1) + ', stops=' + toString_1(this.stops_1) + ', places=' + toString_1(this.places_1) + ')';
  }
  hashCode() {
    var result = hashCode_0(this.kind_1);
    result = imul_0(result, 31) + hashCode_0(this.stops_1) | 0;
    result = imul_0(result, 31) + hashCode_0(this.places_1) | 0;
    return result;
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof Gradient))
      return false;
    if (!equals(this.kind_1, other.kind_1))
      return false;
    if (!equals(this.stops_1, other.stops_1))
      return false;
    if (!equals(this.places_1, other.places_1))
      return false;
    return true;
  }
}
class Mesh_0 {
  constructor(grid) {
    this.grid_1 = grid;
  }
  toString() {
    return 'Mesh(grid=' + toString_1(this.grid_1) + ')';
  }
  hashCode() {
    return hashCode_0(this.grid_1);
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof Mesh_0))
      return false;
    if (!equals(this.grid_1, other.grid_1))
      return false;
    return true;
  }
}
class Companion_28 {
  constructor() {
    this.MOST_STOPS_1 = 64;
  }
  of_s3dezg_k$(value, role) {
    var tmp0_elvis_lhs = get_fields(value);
    var fields = tmp0_elvis_lhs == null ? emptyMap() : tmp0_elvis_lhs;
    var tmp0_safe_receiver = get_array(fields.get_wei43m_k$('linear'));
    var tmp;
    if (tmp0_safe_receiver == null) {
      tmp = null;
    } else {
      var tmp0_elvis_lhs_0 = of$at(fields, 'from', 0);
      var tmp_0 = tmp0_elvis_lhs_0 == null ? 0.0 : tmp0_elvis_lhs_0;
      var tmp1_elvis_lhs = of$at(fields, 'from', 1);
      tmp = to(new Linear_0(tmp_0, tmp1_elvis_lhs == null ? 0.0 : tmp1_elvis_lhs, of$at(fields, 'to', 0), of$at(fields, 'to', 1)), tmp0_safe_receiver);
    }
    var tmp1_elvis_lhs_0 = tmp;
    var tmp_1;
    if (tmp1_elvis_lhs_0 == null) {
      var tmp2_safe_receiver = get_array(fields.get_wei43m_k$('radial'));
      var tmp_2;
      if (tmp2_safe_receiver == null) {
        tmp_2 = null;
      } else {
        tmp_2 = to(new Radial_0(of$at(fields, 'center', 0), of$at(fields, 'center', 1), length_0(fields, 'radius')), tmp2_safe_receiver);
      }
      tmp_1 = tmp_2;
    } else {
      tmp_1 = tmp1_elvis_lhs_0;
    }
    var tmp3_elvis_lhs = tmp_1;
    var tmp_3;
    if (tmp3_elvis_lhs == null) {
      var tmp4_safe_receiver = get_array(fields.get_wei43m_k$('sweep'));
      var tmp_4;
      if (tmp4_safe_receiver == null) {
        tmp_4 = null;
      } else {
        tmp_4 = to(new Sweep_0(of$at(fields, 'center', 0), of$at(fields, 'center', 1)), tmp4_safe_receiver);
      }
      tmp_3 = tmp_4;
    } else {
      tmp_3 = tmp3_elvis_lhs;
    }
    var tmp5_elvis_lhs = tmp_3;
    var tmp_5;
    if (tmp5_elvis_lhs == null) {
      var tmp6_safe_receiver = get_array(fields.get_wei43m_k$('mesh'));
      var tmp7_safe_receiver = tmp6_safe_receiver == null ? null : take(tmp6_safe_receiver, 9);
      var tmp_6;
      if (tmp7_safe_receiver == null) {
        tmp_6 = null;
      } else {
        var destination = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
        var _iterator__ex2g4s = tmp7_safe_receiver.iterator_jk1svi_k$();
        while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
          var element = _iterator__ex2g4s.next_20eer_k$();
          var tmp0_safe_receiver_0 = Companion_instance_26.of_s3dezg_k$(element, role);
          if (tmp0_safe_receiver_0 == null)
            null;
          else {
            destination.add_utx5q5_k$(tmp0_safe_receiver_0);
          }
        }
        tmp_6 = destination;
      }
      var tmp8_safe_receiver = tmp_6;
      var tmp_7;
      if (tmp8_safe_receiver == null) {
        tmp_7 = null;
      } else {
        var tmp_8;
        if (setOf_0([4, 6, 9]).contains_aljjnj_k$(tmp8_safe_receiver.get_size_woubt6_k$())) {
          tmp_8 = new Mesh_0(tmp8_safe_receiver);
        } else {
          var tmp0_safe_receiver_1 = firstOrNull(tmp8_safe_receiver);
          tmp_8 = tmp0_safe_receiver_1 == null ? null : get_paint(tmp0_safe_receiver_1);
        }
        tmp_7 = tmp_8;
      }
      var tmp9_elvis_lhs = tmp_7;
      var tmp_9;
      if (tmp9_elvis_lhs == null) {
        var tmp10_safe_receiver = Companion_instance_26.of_s3dezg_k$(value, role);
        tmp_9 = tmp10_safe_receiver == null ? null : get_paint(tmp10_safe_receiver);
      } else {
        tmp_9 = tmp9_elvis_lhs;
      }
      return tmp_9;
    } else {
      tmp_5 = tmp5_elvis_lhs;
    }
    var _destruct__k2r9zo = tmp_5;
    var kind = _destruct__k2r9zo.component1_7eebsc_k$();
    var stops = _destruct__k2r9zo.component2_7eebsb_k$();
    var tmp0 = take(stops, 64);
    var destination_0 = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
    var _iterator__ex2g4s_0 = tmp0.iterator_jk1svi_k$();
    while (_iterator__ex2g4s_0.hasNext_bitz1p_k$()) {
      var element_0 = _iterator__ex2g4s_0.next_20eer_k$();
      var tmp0_safe_receiver_2 = Companion_instance_26.of_s3dezg_k$(element_0, role);
      if (tmp0_safe_receiver_2 == null)
        null;
      else {
        destination_0.add_utx5q5_k$(tmp0_safe_receiver_2);
      }
    }
    var tmp_10;
    if (destination_0.isEmpty_y1axqb_k$()) {
      return null;
    } else {
      tmp_10 = destination_0;
    }
    var colors = tmp_10;
    var tmp0_elvis_lhs_1 = get_array(fields.get_wei43m_k$('at'));
    var tmp$ret$25 = tmp0_elvis_lhs_1 == null ? emptyList() : tmp0_elvis_lhs_1;
    var tmp0_0 = take(tmp$ret$25, 64);
    var destination_1 = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
    var _iterator__ex2g4s_1 = tmp0_0.iterator_jk1svi_k$();
    while (_iterator__ex2g4s_1.hasNext_bitz1p_k$()) {
      var element_1 = _iterator__ex2g4s_1.next_20eer_k$();
      var tmp0_safe_receiver_3 = get_finite(element_1);
      if (tmp0_safe_receiver_3 == null)
        null;
      else {
        destination_1.add_utx5q5_k$(tmp0_safe_receiver_3);
      }
    }
    var at = destination_1;
    var tmp_11;
    var tmp_12;
    if (at.get_size_woubt6_k$() === colors.get_size_woubt6_k$()) {
      var tmp$ret$33;
      $l$block_0: {
        var tmp_13;
        if (isInterface(at, Collection)) {
          tmp_13 = at.isEmpty_y1axqb_k$();
        } else {
          tmp_13 = false;
        }
        if (tmp_13) {
          tmp$ret$33 = true;
          break $l$block_0;
        }
        var _iterator__ex2g4s_2 = at.iterator_jk1svi_k$();
        while (_iterator__ex2g4s_2.hasNext_bitz1p_k$()) {
          var element_2 = _iterator__ex2g4s_2.next_20eer_k$();
          if (!(0.0 <= element_2 ? element_2 <= 1.0 : false)) {
            tmp$ret$33 = false;
            break $l$block_0;
          }
        }
        tmp$ret$33 = true;
      }
      tmp_12 = tmp$ret$33;
    } else {
      tmp_12 = false;
    }
    if (tmp_12) {
      var tmp0_1 = zipWithNext(at);
      var tmp$ret$35;
      $l$block_2: {
        var tmp_14;
        if (isInterface(tmp0_1, Collection)) {
          tmp_14 = tmp0_1.isEmpty_y1axqb_k$();
        } else {
          tmp_14 = false;
        }
        if (tmp_14) {
          tmp$ret$35 = true;
          break $l$block_2;
        }
        var _iterator__ex2g4s_3 = tmp0_1.iterator_jk1svi_k$();
        while (_iterator__ex2g4s_3.hasNext_bitz1p_k$()) {
          var element_3 = _iterator__ex2g4s_3.next_20eer_k$();
          var a = element_3.component1_7eebsc_k$();
          var b = element_3.component2_7eebsb_k$();
          if (!(a <= b)) {
            tmp$ret$35 = false;
            break $l$block_2;
          }
        }
        tmp$ret$35 = true;
      }
      tmp_11 = tmp$ret$35;
    } else {
      tmp_11 = false;
    }
    var fits = tmp_11;
    var tmp_15;
    if (fits) {
      var destination_2 = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(at, 10));
      var _iterator__ex2g4s_4 = at.iterator_jk1svi_k$();
      while (_iterator__ex2g4s_4.hasNext_bitz1p_k$()) {
        var item = _iterator__ex2g4s_4.next_20eer_k$();
        destination_2.add_utx5q5_k$(item);
      }
      tmp_15 = destination_2;
    } else {
      var this_0 = get_indices_0(colors);
      var destination_3 = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(this_0, 10));
      var inductionVariable = this_0.first_1;
      var last = this_0.last_1;
      if (inductionVariable <= last)
        do {
          var item_0 = inductionVariable;
          inductionVariable = inductionVariable + 1 | 0;
          var tmp_16 = item_0;
          var a_0 = colors.get_size_woubt6_k$() - 1 | 0;
          var tmp$ret$42 = tmp_16 / Math.max(a_0, 1);
          destination_3.add_utx5q5_k$(tmp$ret$42);
        }
         while (!(item_0 === last));
      tmp_15 = destination_3;
    }
    return new Gradient(kind, colors, tmp_15);
  }
}
class Rounded_0 {
  constructor(corners) {
    return new.target.new_com_anthropic_claude_madewidget_bitmaprenderer_tree_ShapeKind_Rounded_isx3x4_k$(corners);
  }
  static new_com_anthropic_claude_madewidget_bitmaprenderer_tree_ShapeKind_Rounded_isx3x4_k$(corners) {
    var $this = createThis(this);
    $this.corners_1 = corners;
    return $this;
  }
  static new_com_anthropic_claude_madewidget_bitmaprenderer_tree_ShapeKind_Rounded_f0ulz2_k$(radius) {
    var list = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(4);
    var inductionVariable = 0;
    if (inductionVariable < 4)
      do {
        var index = inductionVariable;
        inductionVariable = inductionVariable + 1 | 0;
        var tmp$ret$4 = new Corner(radius, false);
        list.add_utx5q5_k$(tmp$ret$4);
      }
       while (inductionVariable < 4);
    return this.new_com_anthropic_claude_madewidget_bitmaprenderer_tree_ShapeKind_Rounded_isx3x4_k$(list);
  }
  toString() {
    return 'Rounded(corners=' + toString_1(this.corners_1) + ')';
  }
  hashCode() {
    return hashCode_0(this.corners_1);
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof Rounded_0))
      return false;
    if (!equals(this.corners_1, other.corners_1))
      return false;
    return true;
  }
}
class Concentric {
  toString() {
    return 'Concentric';
  }
  hashCode() {
    return -1961223069;
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof Concentric))
      return false;
    return true;
  }
}
class Corner {
  constructor(size, isShare) {
    this.size_1 = size;
    this.isShare_1 = isShare;
  }
  toString() {
    return 'Corner(size=' + this.size_1 + ', isShare=' + this.isShare_1 + ')';
  }
  hashCode() {
    var result = getNumberHashCode(this.size_1);
    result = imul_0(result, 31) + getBooleanHashCode(this.isShare_1) | 0;
    return result;
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof Corner))
      return false;
    if (!equals(this.size_1, other.size_1))
      return false;
    if (!(this.isShare_1 === other.isShare_1))
      return false;
    return true;
  }
}
class Companion_29 {
  constructor() {
    Companion_instance_29 = this;
    this.LEAST_CONCENTRIC_RADIUS_1 = 8.0;
    this.Rectangle_1 = Rounded_0.new_com_anthropic_claude_madewidget_bitmaprenderer_tree_ShapeKind_Rounded_f0ulz2_k$(0.0);
    var tmp = this;
    var list = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(4);
    var inductionVariable = 0;
    if (inductionVariable < 4)
      do {
        var index = inductionVariable;
        inductionVariable = inductionVariable + 1 | 0;
        var tmp$ret$4 = new Corner(0.5, true);
        list.add_utx5q5_k$(tmp$ret$4);
      }
       while (inductionVariable < 4);
    tmp.Capsule_1 = Rounded_0.new_com_anthropic_claude_madewidget_bitmaprenderer_tree_ShapeKind_Rounded_isx3x4_k$(list);
  }
  of_r5qjd7_k$(value, isRightToLeft) {
    if (get_string(value) === 'widget')
      return Concentric_instance;
    var tmp0_safe_receiver = get_array(value);
    var tmp;
    if (tmp0_safe_receiver == null) {
      tmp = null;
    } else {
      var tmp_0;
      if (tmp0_safe_receiver.get_size_woubt6_k$() === 4) {
        tmp_0 = tmp0_safe_receiver;
      } else {
        tmp_0 = null;
      }
      tmp = tmp_0;
    }
    var tmp1_elvis_lhs = tmp;
    var tmp_1;
    if (tmp1_elvis_lhs == null) {
      var list = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(4);
      var inductionVariable = 0;
      if (inductionVariable < 4)
        do {
          var index = inductionVariable;
          inductionVariable = inductionVariable + 1 | 0;
          list.add_utx5q5_k$(value);
        }
         while (inductionVariable < 4);
      tmp_1 = list;
    } else {
      tmp_1 = tmp1_elvis_lhs;
    }
    var this_0 = tmp_1;
    var destination = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(this_0, 10));
    var _iterator__ex2g4s = this_0.iterator_jk1svi_k$();
    while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
      var item = _iterator__ex2g4s.next_20eer_k$();
      var tmp0_safe_receiver_0 = get_string(item);
      var tmp_2;
      if (tmp0_safe_receiver_0 == null) {
        tmp_2 = null;
      } else {
        var tmp_3;
        if (endsWith(tmp0_safe_receiver_0, '%')) {
          tmp_3 = tmp0_safe_receiver_0;
        } else {
          tmp_3 = null;
        }
        tmp_2 = tmp_3;
      }
      var tmp1_safe_receiver = tmp_2;
      var tmp2_safe_receiver = tmp1_safe_receiver == null ? null : dropLast_0(tmp1_safe_receiver, 1);
      var tmp_4;
      if (tmp2_safe_receiver == null) {
        tmp_4 = null;
      } else {
        tmp_4 = toDoubleOrNull(tmp2_safe_receiver);
      }
      var tmp3_safe_receiver = tmp_4;
      var tmp_5;
      if (tmp3_safe_receiver == null) {
        tmp_5 = null;
      } else {
        var tmp_6;
        if (isFinite(tmp3_safe_receiver)) {
          tmp_6 = tmp3_safe_receiver;
        } else {
          tmp_6 = null;
        }
        tmp_5 = tmp_6;
      }
      var tmp4_safe_receiver = tmp_5;
      var tmp_7;
      if (tmp4_safe_receiver == null) {
        tmp_7 = null;
      } else {
        tmp_7 = new Corner(coerceIn(tmp4_safe_receiver, 0.0, 100.0) / 100, true);
      }
      var tmp5_elvis_lhs = tmp_7;
      var tmp_8;
      if (tmp5_elvis_lhs == null) {
        var tmp6_safe_receiver = get_length(item);
        var tmp7_elvis_lhs = tmp6_safe_receiver == null ? null : coerceAtLeast_0(tmp6_safe_receiver, 0.0);
        tmp_8 = new Corner(tmp7_elvis_lhs == null ? 0.0 : tmp7_elvis_lhs, false);
      } else {
        tmp_8 = tmp5_elvis_lhs;
      }
      var tmp$ret$9 = tmp_8;
      destination.add_utx5q5_k$(tmp$ret$9);
    }
    var corners = destination;
    var tmp_9;
    if (isRightToLeft) {
      var this_1 = listOf_0([1, 0, 3, 2]);
      var destination_0 = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(this_1, 10));
      var _iterator__ex2g4s_0 = this_1.iterator_jk1svi_k$();
      while (_iterator__ex2g4s_0.hasNext_bitz1p_k$()) {
        var item_0 = _iterator__ex2g4s_0.next_20eer_k$();
        var tmp$ret$21 = corners.get_c1px32_k$(item_0);
        destination_0.add_utx5q5_k$(tmp$ret$21);
      }
      tmp_9 = destination_0;
    } else {
      tmp_9 = corners;
    }
    return Rounded_0.new_com_anthropic_claude_madewidget_bitmaprenderer_tree_ShapeKind_Rounded_isx3x4_k$(tmp_9);
  }
}
class Trim {
  constructor(from, to) {
    this.from_1 = from;
    this.to_1 = to;
  }
  toString() {
    return 'Trim(from=' + this.from_1 + ', to=' + this.to_1 + ')';
  }
  hashCode() {
    var result = getNumberHashCode(this.from_1);
    result = imul_0(result, 31) + getNumberHashCode(this.to_1) | 0;
    return result;
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof Trim))
      return false;
    if (!equals(this.from_1, other.from_1))
      return false;
    if (!equals(this.to_1, other.to_1))
      return false;
    return true;
  }
}
class Cap extends Enum {}
class Companion_30 {
  of_ml0nxs_k$(value) {
    var tmp0_elvis_lhs = get_fields(value);
    var tmp;
    if (tmp0_elvis_lhs == null) {
      return null;
    } else {
      tmp = tmp0_elvis_lhs;
    }
    var fields = tmp;
    var tmp0_elvis_lhs_0 = get_array(fields.get_wei43m_k$('dash'));
    var tmp$ret$0 = tmp0_elvis_lhs_0 == null ? emptyList() : tmp0_elvis_lhs_0;
    var tmp0 = take(tmp$ret$0, 8);
    var destination = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
    var _iterator__ex2g4s = tmp0.iterator_jk1svi_k$();
    while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
      var element = _iterator__ex2g4s.next_20eer_k$();
      var tmp0_safe_receiver = get_length(element);
      var tmp0_safe_receiver_0 = tmp0_safe_receiver == null ? null : coerceIn(tmp0_safe_receiver, 0.0, 1000.0);
      if (tmp0_safe_receiver_0 == null)
        null;
      else {
        destination.add_utx5q5_k$(tmp0_safe_receiver_0);
      }
    }
    var dash = destination;
    var tmp1_safe_receiver = length_0(fields, 'width');
    var tmp2_elvis_lhs = tmp1_safe_receiver == null ? null : coerceIn(tmp1_safe_receiver, 0.0, 200.0);
    var tmp_0 = tmp2_elvis_lhs == null ? 1.0 : tmp2_elvis_lhs;
    var tmp0_0 = get_entries_3();
    var tmp$ret$8;
    $l$block: {
      var _iterator__ex2g4s_0 = tmp0_0.iterator_jk1svi_k$();
      while (_iterator__ex2g4s_0.hasNext_bitz1p_k$()) {
        var element_0 = _iterator__ex2g4s_0.next_20eer_k$();
        if (element_0.name_1 === get_string(fields.get_wei43m_k$('cap'))) {
          tmp$ret$8 = element_0;
          break $l$block;
        }
      }
      tmp$ret$8 = null;
    }
    var tmp3_elvis_lhs = tmp$ret$8;
    var tmp_1 = tmp3_elvis_lhs == null ? Cap_Butt_getInstance() : tmp3_elvis_lhs;
    var tmp_2 = sum_0(dash) >= 1 ? dash : emptyList();
    var tmp4_safe_receiver = get_array(fields.get_wei43m_k$('trim'));
    var tmp_3;
    if (tmp4_safe_receiver == null) {
      tmp_3 = null;
    } else {
      var destination_0 = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
      var _iterator__ex2g4s_1 = tmp4_safe_receiver.iterator_jk1svi_k$();
      while (_iterator__ex2g4s_1.hasNext_bitz1p_k$()) {
        var element_1 = _iterator__ex2g4s_1.next_20eer_k$();
        var tmp0_safe_receiver_1 = get_unitInterval(element_1);
        var tmp0_safe_receiver_2 = tmp0_safe_receiver_1 == null ? null : tmp0_safe_receiver_1;
        if (tmp0_safe_receiver_2 == null)
          null;
        else {
          destination_0.add_utx5q5_k$(tmp0_safe_receiver_2);
        }
      }
      tmp_3 = destination_0;
    }
    var tmp5_safe_receiver = tmp_3;
    var tmp_4;
    if (tmp5_safe_receiver == null) {
      tmp_4 = null;
    } else {
      var tmp_5;
      if (tmp5_safe_receiver.get_size_woubt6_k$() === 2) {
        tmp_5 = tmp5_safe_receiver;
      } else {
        tmp_5 = null;
      }
      tmp_4 = tmp_5;
    }
    var tmp6_safe_receiver = tmp_4;
    var tmp_6;
    if (tmp6_safe_receiver == null) {
      tmp_6 = null;
    } else {
      tmp_6 = new Trim(tmp6_safe_receiver.get_c1px32_k$(0), tmp6_safe_receiver.get_c1px32_k$(1));
    }
    return new Stroke(tmp_0, tmp_1, tmp_2, tmp_6);
  }
}
class Stroke {
  constructor(width, cap, dash, trim) {
    cap = cap === VOID ? Cap_Butt_getInstance() : cap;
    dash = dash === VOID ? emptyList() : dash;
    trim = trim === VOID ? null : trim;
    this.width_1 = width;
    this.cap_1 = cap;
    this.dash_1 = dash;
    this.trim_1 = trim;
  }
  copy_5urr3y_k$(width, cap, dash, trim) {
    return new Stroke(width, cap, dash, trim);
  }
  copy$default_1vfnbi_k$(width, cap, dash, trim, $super) {
    width = width === VOID ? this.width_1 : width;
    cap = cap === VOID ? this.cap_1 : cap;
    dash = dash === VOID ? this.dash_1 : dash;
    trim = trim === VOID ? this.trim_1 : trim;
    return $super === VOID ? this.copy_5urr3y_k$(width, cap, dash, trim) : $super.copy_5urr3y_k$.call(this, width, cap, dash, trim);
  }
  toString() {
    return 'Stroke(width=' + this.width_1 + ', cap=' + this.cap_1.toString() + ', dash=' + toString_1(this.dash_1) + ', trim=' + toString_0(this.trim_1) + ')';
  }
  hashCode() {
    var result = getNumberHashCode(this.width_1);
    result = imul_0(result, 31) + this.cap_1.hashCode() | 0;
    result = imul_0(result, 31) + hashCode_0(this.dash_1) | 0;
    result = imul_0(result, 31) + (this.trim_1 == null ? 0 : this.trim_1.hashCode()) | 0;
    return result;
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof Stroke))
      return false;
    if (!equals(this.width_1, other.width_1))
      return false;
    if (!this.cap_1.equals(other.cap_1))
      return false;
    if (!equals(this.dash_1, other.dash_1))
      return false;
    if (!equals(this.trim_1, other.trim_1))
      return false;
    return true;
  }
}
class Companion_31 {
  constructor() {
    Companion_instance_31 = this;
    this.SMALLEST_1 = 11.0;
    this.LARGEST_1 = 1000.0;
    this.Bare_1 = new TextStyle(14.0, null, 0.0);
  }
}
class TextStyle {
  constructor(size, lineHeight, letterSpacing, weight, family, isItalic, hasMonospacedDigits, align, decoration, paint, shadow) {
    Companion_getInstance_31();
    size = size === VOID ? 16.0 : size;
    lineHeight = lineHeight === VOID ? 24.0 : lineHeight;
    letterSpacing = letterSpacing === VOID ? 0.5 : letterSpacing;
    weight = weight === VOID ? 400 : weight;
    family = family === VOID ? null : family;
    isItalic = isItalic === VOID ? false : isItalic;
    hasMonospacedDigits = hasMonospacedDigits === VOID ? false : hasMonospacedDigits;
    align = align === VOID ? 'Start' : align;
    decoration = decoration === VOID ? 'None' : decoration;
    paint = paint === VOID ? null : paint;
    shadow = shadow === VOID ? null : shadow;
    this.size_1 = size;
    this.lineHeight_1 = lineHeight;
    this.letterSpacing_1 = letterSpacing;
    this.weight_1 = weight;
    this.family_1 = family;
    this.isItalic_1 = isItalic;
    this.hasMonospacedDigits_1 = hasMonospacedDigits;
    this.align_1 = align;
    this.decoration_1 = decoration;
    this.paint_1 = paint;
    this.shadow_1 = shadow;
  }
  merged_amtqv4_k$(own, role) {
    var tmp0_safe_receiver = length_0(own, 'fontSize');
    var tmp1_elvis_lhs = tmp0_safe_receiver == null ? null : coerceIn(tmp0_safe_receiver, 11.0, 1000.0);
    var tmp = tmp1_elvis_lhs == null ? this.size_1 : tmp1_elvis_lhs;
    var tmp2_safe_receiver = length_0(own, 'lineHeight');
    var tmp3_elvis_lhs = tmp2_safe_receiver == null ? null : coerceIn(tmp2_safe_receiver, 0.0, 2 * 1000.0);
    var tmp_0;
    if (tmp3_elvis_lhs == null) {
      var this_0 = this.lineHeight_1;
      var tmp_1;
      var key = 'fontSize';
      if (!(isInterface(own, KtMap) ? own : THROW_CCE()).containsKey_aw81wo_k$(key)) {
        tmp_1 = this_0;
      } else {
        tmp_1 = null;
      }
      tmp_0 = tmp_1;
    } else {
      tmp_0 = tmp3_elvis_lhs;
    }
    var tmp_2 = tmp_0;
    var tmp4_safe_receiver = length_0(own, 'letterSpacing');
    var tmp5_elvis_lhs = tmp4_safe_receiver == null ? null : coerceIn(tmp4_safe_receiver, -100.0, 100.0);
    var tmp_3 = tmp5_elvis_lhs == null ? this.letterSpacing_1 : tmp5_elvis_lhs;
    var tmp6_safe_receiver = get_int(own.get_wei43m_k$('fontWeight'));
    var tmp_4;
    if (tmp6_safe_receiver == null) {
      tmp_4 = null;
    } else {
      tmp_4 = imul_0((tmp6_safe_receiver + 50 | 0) / 100 | 0, 100);
    }
    var tmp7_safe_receiver = tmp_4;
    var tmp8_elvis_lhs = tmp7_safe_receiver == null ? null : coerceIn_0(tmp7_safe_receiver, 100, 900);
    var tmp_5 = tmp8_elvis_lhs == null ? this.weight_1 : tmp8_elvis_lhs;
    var tmp9_elvis_lhs = get_string(own.get_wei43m_k$('fontFamily'));
    var tmp_6 = tmp9_elvis_lhs == null ? this.family_1 : tmp9_elvis_lhs;
    var tmp10_safe_receiver = get_string(own.get_wei43m_k$('fontStyle'));
    var tmp11_elvis_lhs = tmp10_safe_receiver == null ? null : equals(tmp10_safe_receiver, 'Italic');
    var tmp_7 = tmp11_elvis_lhs == null ? this.isItalic_1 : tmp11_elvis_lhs;
    var tmp12_safe_receiver = get_string(own.get_wei43m_k$('fontFeatureSettings'));
    var tmp13_elvis_lhs = tmp12_safe_receiver == null ? null : contains_2(tmp12_safe_receiver, 'tnum');
    var tmp_8 = tmp13_elvis_lhs == null ? this.hasMonospacedDigits_1 : tmp13_elvis_lhs;
    var tmp14_elvis_lhs = get_string(own.get_wei43m_k$('textAlign'));
    var tmp_9 = tmp14_elvis_lhs == null ? this.align_1 : tmp14_elvis_lhs;
    var tmp15_elvis_lhs = get_string(own.get_wei43m_k$('textDecoration'));
    var tmp_10 = tmp15_elvis_lhs == null ? this.decoration_1 : tmp15_elvis_lhs;
    var tmp16_elvis_lhs = Companion_instance_28.of_s3dezg_k$(own.get_wei43m_k$('color'), role);
    var tmp17_elvis_lhs = tmp16_elvis_lhs == null ? Companion_instance_28.of_s3dezg_k$(own.get_wei43m_k$('brush'), role) : tmp16_elvis_lhs;
    var tmp_11 = tmp17_elvis_lhs == null ? this.paint_1 : tmp17_elvis_lhs;
    var tmp18_safe_receiver = get_fields(own.get_wei43m_k$('shadow'));
    var tmp_12;
    if (tmp18_safe_receiver == null) {
      tmp_12 = null;
    } else {
      tmp_12 = new Shadow_0(Companion_instance_26.of_s3dezg_k$(tmp18_safe_receiver.get_wei43m_k$('color'), role), length_0(tmp18_safe_receiver, 'radius'), length_0(tmp18_safe_receiver, 'x'), length_0(tmp18_safe_receiver, 'y'));
    }
    var tmp19_elvis_lhs = tmp_12;
    return new TextStyle(tmp, tmp_2, tmp_3, tmp_5, tmp_6, tmp_7, tmp_8, tmp_9, tmp_10, tmp_11, tmp19_elvis_lhs == null ? this.shadow_1 : tmp19_elvis_lhs);
  }
  toString() {
    return 'TextStyle(size=' + this.size_1 + ', lineHeight=' + this.lineHeight_1 + ', letterSpacing=' + this.letterSpacing_1 + ', weight=' + this.weight_1 + ', family=' + this.family_1 + ', isItalic=' + this.isItalic_1 + ', hasMonospacedDigits=' + this.hasMonospacedDigits_1 + ', align=' + this.align_1 + ', decoration=' + this.decoration_1 + ', paint=' + toString_0(this.paint_1) + ', shadow=' + toString_0(this.shadow_1) + ')';
  }
  hashCode() {
    var result = getNumberHashCode(this.size_1);
    result = imul_0(result, 31) + (this.lineHeight_1 == null ? 0 : getNumberHashCode(this.lineHeight_1)) | 0;
    result = imul_0(result, 31) + getNumberHashCode(this.letterSpacing_1) | 0;
    result = imul_0(result, 31) + this.weight_1 | 0;
    result = imul_0(result, 31) + (this.family_1 == null ? 0 : getStringHashCode(this.family_1)) | 0;
    result = imul_0(result, 31) + getBooleanHashCode(this.isItalic_1) | 0;
    result = imul_0(result, 31) + getBooleanHashCode(this.hasMonospacedDigits_1) | 0;
    result = imul_0(result, 31) + getStringHashCode(this.align_1) | 0;
    result = imul_0(result, 31) + getStringHashCode(this.decoration_1) | 0;
    result = imul_0(result, 31) + (this.paint_1 == null ? 0 : hashCode_0(this.paint_1)) | 0;
    result = imul_0(result, 31) + (this.shadow_1 == null ? 0 : hashCode_0(this.shadow_1)) | 0;
    return result;
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof TextStyle))
      return false;
    if (!equals(this.size_1, other.size_1))
      return false;
    if (!equals(this.lineHeight_1, other.lineHeight_1))
      return false;
    if (!equals(this.letterSpacing_1, other.letterSpacing_1))
      return false;
    if (!(this.weight_1 === other.weight_1))
      return false;
    if (!(this.family_1 == other.family_1))
      return false;
    if (!(this.isItalic_1 === other.isItalic_1))
      return false;
    if (!(this.hasMonospacedDigits_1 === other.hasMonospacedDigits_1))
      return false;
    if (!(this.align_1 === other.align_1))
      return false;
    if (!(this.decoration_1 === other.decoration_1))
      return false;
    if (!equals(this.paint_1, other.paint_1))
      return false;
    if (!equals(this.shadow_1, other.shadow_1))
      return false;
    return true;
  }
}
class Shadow_0 {
  constructor(color, radius, x, y) {
    var tmp = this;
    tmp.color_1 = color == null ? new Fixed(Companion_getInstance_25().Black_1) : color;
    var tmp_0 = this;
    tmp_0.radius_1 = coerceIn(radius == null ? 0.0 : radius, 0.0, 200.0);
    var tmp_1 = this;
    tmp_1.x_1 = x == null ? 0.0 : x;
    var tmp_2 = this;
    tmp_2.y_1 = y == null ? 0.0 : y;
  }
}
class Companion_32 {
  of_mr65hl_k$(props) {
    var tmp0_safe_receiver = get_array(props.get_wei43m_k$('during'));
    var tmp;
    if (tmp0_safe_receiver == null) {
      tmp = null;
    } else {
      var tmp_0;
      if (tmp0_safe_receiver.get_size_woubt6_k$() === 2) {
        tmp_0 = tmp0_safe_receiver;
      } else {
        tmp_0 = null;
      }
      tmp = tmp_0;
    }
    var tmp1_elvis_lhs = tmp;
    var tmp_1;
    if (tmp1_elvis_lhs == null) {
      return null;
    } else {
      tmp_1 = tmp1_elvis_lhs;
    }
    var ends = tmp_1;
    var tmp2_elvis_lhs = get_epochMillis(ends.get_c1px32_k$(0));
    var tmp_2;
    if (tmp2_elvis_lhs == null) {
      return null;
    } else {
      tmp_2 = tmp2_elvis_lhs;
    }
    var start = tmp_2;
    var tmp3_safe_receiver = get_epochMillis(ends.get_c1px32_k$(1));
    var tmp_3;
    if (tmp3_safe_receiver == null) {
      tmp_3 = null;
    } else {
      var tmp_4;
      if (compare(tmp3_safe_receiver, start) > 0) {
        tmp_4 = tmp3_safe_receiver;
      } else {
        tmp_4 = null;
      }
      tmp_3 = tmp_4;
    }
    var tmp4_safe_receiver = tmp_3;
    var tmp_5;
    if (tmp4_safe_receiver == null) {
      tmp_5 = null;
    } else {
      tmp_5 = new TimerInterval(start, tmp4_safe_receiver);
    }
    return tmp_5;
  }
}
class TimerInterval {
  constructor(startMillis, endMillis) {
    this.startMillis_1 = startMillis;
    this.endMillis_1 = endMillis;
  }
  toString() {
    return 'TimerInterval(startMillis=' + this.startMillis_1.toString() + ', endMillis=' + this.endMillis_1.toString() + ')';
  }
  hashCode() {
    var result = this.startMillis_1.hashCode();
    result = imul_0(result, 31) + this.endMillis_1.hashCode() | 0;
    return result;
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof TimerInterval))
      return false;
    if (!equalsLong(this.startMillis_1, other.startMillis_1))
      return false;
    if (!equalsLong(this.endMillis_1, other.endMillis_1))
      return false;
    return true;
  }
}
class Companion_33 {
  of_xga7kn_k$(width, height) {
    return height < 280 ? width < 250 ? WidgetSize_Small_getInstance() : WidgetSize_Wide_getInstance() : width < 250 ? WidgetSize_Tall_getInstance() : WidgetSize_Large_getInstance();
  }
}
class WidgetSize extends Enum {
  constructor(name, ordinal, wire, usualWidth, usualHeight) {
    super(name, ordinal);
    this.wire_1 = wire;
    this.usualWidth_1 = usualWidth;
    this.usualHeight_1 = usualHeight;
  }
}
class LayoutCut {
  constructor(fault, text, isPlainToSee) {
    text = text === VOID ? null : text;
    isPlainToSee = isPlainToSee === VOID ? false : isPlainToSee;
    this.fault_1 = fault;
    this.text_1 = text;
    this.isPlainToSee_1 = isPlainToSee;
  }
}
class Companion_34 {
  constructor() {
    this.CONTROL_1 = 'control';
    this.LEAST_SCALE_1 = 0.8;
    this.OFFER_ROOM_1 = 30;
    this.LEAST_SCALE_ABOVE_OFFER_1 = 0.7;
  }
}
class WidgetCanvas {
  constructor(width, height, size, scale, part) {
    size = size === VOID ? Companion_instance_33.of_xga7kn_k$(width, height) : size;
    scale = scale === VOID ? 1.0 : scale;
    part = part === VOID ? null : part;
    this.width_1 = width;
    this.height_1 = height;
    this.size_1 = size;
    this.scale_1 = scale;
    this.part_1 = part;
  }
  get_zoom_woywws_k$() {
    var a = this.scale_1;
    return Math.max(a, 1.0);
  }
  get_aboveOffer_at5phk_k$() {
    var tmp0 = 1 - 30 * this.get_zoom_woywws_k$() / this.height_1;
    var b = 0.7 * this.get_zoom_woywws_k$() / this.scale_1;
    var it = Math.max(tmp0, b);
    return this.copy$default_4r9kj3_k$(VOID, this.height_1 * it, VOID, this.scale_1 * it);
  }
  copy_jpn0bt_k$(width, height, size, scale, part) {
    return new WidgetCanvas(width, height, size, scale, part);
  }
  copy$default_4r9kj3_k$(width, height, size, scale, part, $super) {
    width = width === VOID ? this.width_1 : width;
    height = height === VOID ? this.height_1 : height;
    size = size === VOID ? this.size_1 : size;
    scale = scale === VOID ? this.scale_1 : scale;
    part = part === VOID ? this.part_1 : part;
    return $super === VOID ? this.copy_jpn0bt_k$(width, height, size, scale, part) : $super.copy_jpn0bt_k$.call(this, width, height, size, scale, part);
  }
  toString() {
    return 'WidgetCanvas(width=' + this.width_1 + ', height=' + this.height_1 + ', size=' + this.size_1.toString() + ', scale=' + this.scale_1 + ', part=' + this.part_1 + ')';
  }
  hashCode() {
    var result = getNumberHashCode(this.width_1);
    result = imul_0(result, 31) + getNumberHashCode(this.height_1) | 0;
    result = imul_0(result, 31) + this.size_1.hashCode() | 0;
    result = imul_0(result, 31) + getNumberHashCode(this.scale_1) | 0;
    result = imul_0(result, 31) + (this.part_1 == null ? 0 : getStringHashCode(this.part_1)) | 0;
    return result;
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof WidgetCanvas))
      return false;
    if (!equals(this.width_1, other.width_1))
      return false;
    if (!equals(this.height_1, other.height_1))
      return false;
    if (!this.size_1.equals(other.size_1))
      return false;
    if (!equals(this.scale_1, other.scale_1))
      return false;
    if (!(this.part_1 == other.part_1))
      return false;
    return true;
  }
}
class Act_0 {
  constructor(action, args) {
    this.action_1 = action;
    this.args_1 = args;
  }
  toString() {
    return 'Act(action=' + this.action_1 + ', args=' + this.args_1 + ')';
  }
  hashCode() {
    var result = this.action_1 == null ? 0 : getStringHashCode(this.action_1);
    result = imul_0(result, 31) + (this.args_1 == null ? 0 : getStringHashCode(this.args_1)) | 0;
    return result;
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof Act_0))
      return false;
    if (!(this.action_1 == other.action_1))
      return false;
    if (!(this.args_1 == other.args_1))
      return false;
    return true;
  }
}
class Link_0 {
  constructor(url) {
    this.url_1 = url;
  }
  toString() {
    return 'Link(url=' + this.url_1 + ')';
  }
  hashCode() {
    return this.url_1 == null ? 0 : getStringHashCode(this.url_1);
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof Link_0))
      return false;
    if (!(this.url_1 == other.url_1))
      return false;
    return true;
  }
}
class Companion_35 {
  constructor() {
    Companion_instance_35 = this;
    this.knownTypes_1 = setOf_0(['Row', 'Column', 'Box', 'Text', 'Chronometer', 'TextClock', 'Icon', 'Image', 'Canvas', 'Painting', 'Chart', 'Dots', 'Progress', 'LazyColumn']);
  }
  of_j3brrd_k$(json) {
    var tmp0_safe_receiver = json instanceof JsonObject ? json : null;
    var tmp;
    if (tmp0_safe_receiver == null) {
      tmp = null;
    } else {
      var result = LinkedHashMap.new_kotlin_collections_LinkedHashMap_ga0any_k$();
      var _iterator__ex2g4s = tmp0_safe_receiver.get_entries_p20ztl_k$().iterator_jk1svi_k$();
      while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
        var entry = _iterator__ex2g4s.next_20eer_k$();
        var it = entry.get_value_j01efc_k$();
        if (!equals(it, JsonNull_getInstance())) {
          result.put_4fpzoq_k$(entry.get_key_18j28a_k$(), entry.get_value_j01efc_k$());
        }
      }
      tmp = result;
    }
    var tmp1_elvis_lhs = tmp;
    var tmp_0;
    if (tmp1_elvis_lhs == null) {
      return null;
    } else {
      tmp_0 = tmp1_elvis_lhs;
    }
    var fields = tmp_0;
    var tmp2_elvis_lhs = text_1(fields.get_wei43m_k$('type'));
    var tmp_1;
    if (tmp2_elvis_lhs == null) {
      return null;
    } else {
      tmp_1 = tmp2_elvis_lhs;
    }
    var type = tmp_1;
    var tmp3_safe_receiver = fields.get_wei43m_k$('props');
    var tmp_2;
    if (tmp3_safe_receiver == null) {
      tmp_2 = null;
    } else {
      var tmp0_elvis_lhs = tmp3_safe_receiver instanceof JsonObject ? tmp3_safe_receiver : null;
      var tmp_3;
      if (tmp0_elvis_lhs == null) {
        return null;
      } else {
        tmp_3 = tmp0_elvis_lhs;
      }
      tmp_2 = tmp_3;
    }
    var tmp0_elvis_lhs_0 = tmp_2;
    var this_0 = tmp0_elvis_lhs_0 == null ? emptyMap() : tmp0_elvis_lhs_0;
    var result_0 = LinkedHashMap.new_kotlin_collections_LinkedHashMap_ga0any_k$();
    var _iterator__ex2g4s_0 = this_0.get_entries_p20ztl_k$().iterator_jk1svi_k$();
    while (_iterator__ex2g4s_0.hasNext_bitz1p_k$()) {
      var entry_0 = _iterator__ex2g4s_0.next_20eer_k$();
      var it_0 = entry_0.get_value_j01efc_k$();
      if (!equals(it_0, JsonNull_getInstance())) {
        result_0.put_4fpzoq_k$(entry_0.get_key_18j28a_k$(), entry_0.get_value_j01efc_k$());
      }
    }
    var props = result_0;
    var tmp4_safe_receiver = fields.get_wei43m_k$('text');
    var tmp_4;
    if (tmp4_safe_receiver == null) {
      tmp_4 = null;
    } else {
      var tmp0_elvis_lhs_1 = text_1(tmp4_safe_receiver);
      var tmp_5;
      if (tmp0_elvis_lhs_1 == null) {
        return null;
      } else {
        tmp_5 = tmp0_elvis_lhs_1;
      }
      tmp_4 = tmp_5;
    }
    var tmp0_elvis_lhs_2 = tmp_4;
    var text = tmp0_elvis_lhs_2 == null ? '' : tmp0_elvis_lhs_2;
    var tmp5_safe_receiver = fields.get_wei43m_k$('children');
    var tmp_6;
    if (tmp5_safe_receiver == null) {
      tmp_6 = null;
    } else {
      var tmp0_elvis_lhs_3 = tmp5_safe_receiver instanceof JsonArray ? tmp5_safe_receiver : null;
      var tmp_7;
      if (tmp0_elvis_lhs_3 == null) {
        return null;
      } else {
        tmp_7 = tmp0_elvis_lhs_3;
      }
      tmp_6 = tmp_7;
    }
    var tmp0_elvis_lhs_4 = tmp_6;
    var this_1 = tmp0_elvis_lhs_4 == null ? emptyList() : tmp0_elvis_lhs_4;
    var destination = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(this_1, 10));
    var _iterator__ex2g4s_1 = this_1.iterator_jk1svi_k$();
    while (_iterator__ex2g4s_1.hasNext_bitz1p_k$()) {
      var item = _iterator__ex2g4s_1.next_20eer_k$();
      var tmp0_elvis_lhs_5 = Companion_getInstance_35().of_j3brrd_k$(item);
      var tmp_8;
      if (tmp0_elvis_lhs_5 == null) {
        return null;
      } else {
        tmp_8 = tmp0_elvis_lhs_5;
      }
      var tmp$ret$17 = tmp_8;
      destination.add_utx5q5_k$(tmp$ret$17);
    }
    var children = destination;
    return new WidgetNode(type, new JsonObject(props), text, children);
  }
}
class WidgetNode {
  constructor(type, props, text, children, isHidden) {
    Companion_getInstance_35();
    props = props === VOID ? new JsonObject(emptyMap()) : props;
    text = text === VOID ? '' : text;
    children = children === VOID ? emptyList() : children;
    isHidden = isHidden === VOID ? false : isHidden;
    this.type_1 = type;
    this.props_1 = props;
    this.text_1 = text;
    this.children_1 = children;
    this.isHidden_1 = isHidden;
  }
  get_isList_ew1iwh_k$() {
    return this.type_1 === 'LazyColumn';
  }
  get_steps_iyq03i_k$() {
    var tmp = this.props_1.get_6bo4tg_k$('modifier');
    var tmp0_elvis_lhs = tmp instanceof JsonArray ? tmp : null;
    var tmp$ret$0 = tmp0_elvis_lhs == null ? emptyList() : tmp0_elvis_lhs;
    var tmp0 = take(tmp$ret$0, 32);
    var destination = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
    var _iterator__ex2g4s = tmp0.iterator_jk1svi_k$();
    while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
      var element = _iterator__ex2g4s.next_20eer_k$();
      if (element instanceof JsonArray) {
        destination.add_utx5q5_k$(element);
      }
    }
    return destination;
  }
  get_clickable_nz74qv_k$() {
    var tmp0 = this.get_steps_iyq03i_k$();
    var tmp$ret$0;
    $l$block: {
      var _iterator__ex2g4s = tmp0.iterator_jk1svi_k$();
      while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
        var element = _iterator__ex2g4s.next_20eer_k$();
        if (text_1(firstOrNull(element)) === 'clickable') {
          tmp$ret$0 = element;
          break $l$block;
        }
      }
      tmp$ret$0 = null;
    }
    var tmp0_safe_receiver = tmp$ret$0;
    var tmp;
    if (tmp0_safe_receiver == null) {
      tmp = null;
    } else {
      var tmp_0 = getOrNull_1(tmp0_safe_receiver, 1);
      var tmp0_elvis_lhs = tmp_0 instanceof JsonObject ? tmp_0 : null;
      tmp = tmp0_elvis_lhs == null ? new JsonObject(emptyMap()) : tmp0_elvis_lhs;
    }
    return tmp;
  }
  get_control_h02tf8_k$() {
    var tmp0_elvis_lhs = this.get_clickable_nz74qv_k$();
    var tmp;
    if (tmp0_elvis_lhs == null) {
      return null;
    } else {
      tmp = tmp0_elvis_lhs;
    }
    var tap = tmp;
    var tmp1_elvis_lhs = text_1(tap.get_6bo4tg_k$('action'));
    var tmp_0;
    if (tmp1_elvis_lhs == null) {
      return new Link_0(text_1(tap.get_6bo4tg_k$('url')));
    } else {
      tmp_0 = tmp1_elvis_lhs;
    }
    var action = tmp_0;
    var tmp_1 = tap.get_6bo4tg_k$('checked');
    var tmp2_safe_receiver = tmp_1 instanceof JsonPrimitive ? tmp_1 : null;
    var tmp3_safe_receiver = tmp2_safe_receiver == null ? null : get_booleanOrNull(tmp2_safe_receiver);
    var tmp_2;
    if (tmp3_safe_receiver == null) {
      tmp_2 = null;
    } else {
      var tmp_3;
      if (!(text_1(tap.get_6bo4tg_k$('role')) === 'RadioButton')) {
        tmp_3 = tmp3_safe_receiver;
      } else {
        tmp_3 = null;
      }
      tmp_2 = tmp_3;
    }
    var checked = tmp_2;
    var tmp_4;
    if (checked == null) {
      var tmp4_safe_receiver = tap.get_6bo4tg_k$('args');
      tmp_4 = tmp4_safe_receiver == null ? null : toString_1(tmp4_safe_receiver);
    } else {
      var tmp_5 = tap.get_6bo4tg_k$('args');
      var tmp0_elvis_lhs_0 = tmp_5 instanceof JsonObject ? tmp_5 : null;
      var tmp$ret$2 = tmp0_elvis_lhs_0 == null ? emptyMap() : tmp0_elvis_lhs_0;
      tmp_4 = (new JsonObject(plus_3(tmp$ret$2, to('value', JsonPrimitive_1(!checked))))).toString();
    }
    var args = tmp_4;
    var tmp_6;
    if ((args == null ? '' : args).length > 1024) {
      tmp_6 = new Act_0(null, null);
    } else {
      tmp_6 = new Act_0(action, args);
    }
    return tmp_6;
  }
  string_m28nxz_k$(name) {
    return text_1(this.props_1.get_6bo4tg_k$(name));
  }
  isOn_xo5n7z_k$(name) {
    var tmp = this.props_1.get_6bo4tg_k$(name);
    var tmp0_safe_receiver = tmp instanceof JsonPrimitive ? tmp : null;
    var tmp_0;
    if (tmp0_safe_receiver == null) {
      tmp_0 = null;
    } else {
      var tmp_1;
      if (!tmp0_safe_receiver.get_isString_zep7bw_k$()) {
        tmp_1 = tmp0_safe_receiver;
      } else {
        tmp_1 = null;
      }
      tmp_0 = tmp_1;
    }
    var tmp1_safe_receiver = tmp_0;
    return (tmp1_safe_receiver == null ? null : get_booleanOrNull(tmp1_safe_receiver)) === true;
  }
  contains_dwqvbo_k$(test) {
    var tmp;
    if (test(this)) {
      tmp = true;
    } else {
      var tmp0 = this.children_1;
      var tmp$ret$0;
      $l$block_0: {
        var tmp_0;
        if (isInterface(tmp0, Collection)) {
          tmp_0 = tmp0.isEmpty_y1axqb_k$();
        } else {
          tmp_0 = false;
        }
        if (tmp_0) {
          tmp$ret$0 = false;
          break $l$block_0;
        }
        var _iterator__ex2g4s = tmp0.iterator_jk1svi_k$();
        while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
          var element = _iterator__ex2g4s.next_20eer_k$();
          if (element.contains_dwqvbo_k$(test)) {
            tmp$ret$0 = true;
            break $l$block_0;
          }
        }
        tmp$ret$0 = false;
      }
      tmp = tmp$ret$0;
    }
    return tmp;
  }
  get_paints_hxz7by_k$() {
    return this.contains_dwqvbo_k$(WidgetNode$_get_paints_$lambda_41dmbb);
  }
  toString() {
    return 'WidgetNode';
  }
  hashCode() {
    var result = getStringHashCode(this.type_1);
    result = imul_0(result, 31) + this.props_1.hashCode() | 0;
    result = imul_0(result, 31) + getStringHashCode(this.text_1) | 0;
    result = imul_0(result, 31) + hashCode_0(this.children_1) | 0;
    result = imul_0(result, 31) + getBooleanHashCode(this.isHidden_1) | 0;
    return result;
  }
  equals(other) {
    if (this === other)
      return true;
    if (!(other instanceof WidgetNode))
      return false;
    if (!(this.type_1 === other.type_1))
      return false;
    if (!this.props_1.equals(other.props_1))
      return false;
    if (!(this.text_1 === other.text_1))
      return false;
    if (!equals(this.children_1, other.children_1))
      return false;
    if (!(this.isHidden_1 === other.isHidden_1))
      return false;
    return true;
  }
}
function get_indices(_this__u8e3s4) {
  return new IntRange(0, get_lastIndex(_this__u8e3s4));
}
function indexOf(_this__u8e3s4, element) {
  if (element == null) {
    var inductionVariable = 0;
    var last = _this__u8e3s4.length - 1 | 0;
    if (inductionVariable <= last)
      do {
        var index = inductionVariable;
        inductionVariable = inductionVariable + 1 | 0;
        if (_this__u8e3s4[index] == null) {
          return index;
        }
      }
       while (inductionVariable <= last);
  } else {
    var inductionVariable_0 = 0;
    var last_0 = _this__u8e3s4.length - 1 | 0;
    if (inductionVariable_0 <= last_0)
      do {
        var index_0 = inductionVariable_0;
        inductionVariable_0 = inductionVariable_0 + 1 | 0;
        if (equals(element, _this__u8e3s4[index_0])) {
          return index_0;
        }
      }
       while (inductionVariable_0 <= last_0);
  }
  return -1;
}
function get_lastIndex(_this__u8e3s4) {
  return _this__u8e3s4.length - 1 | 0;
}
function joinToString(_this__u8e3s4, separator, prefix, postfix, limit, truncated, transform) {
  separator = separator === VOID ? ', ' : separator;
  prefix = prefix === VOID ? '' : prefix;
  postfix = postfix === VOID ? '' : postfix;
  limit = limit === VOID ? -1 : limit;
  truncated = truncated === VOID ? '...' : truncated;
  transform = transform === VOID ? null : transform;
  return joinTo(_this__u8e3s4, StringBuilder.new_kotlin_text_StringBuilder_u46mrb_k$(), separator, prefix, postfix, limit, truncated, transform).toString();
}
function joinTo(_this__u8e3s4, buffer, separator, prefix, postfix, limit, truncated, transform) {
  separator = separator === VOID ? ', ' : separator;
  prefix = prefix === VOID ? '' : prefix;
  postfix = postfix === VOID ? '' : postfix;
  limit = limit === VOID ? -1 : limit;
  truncated = truncated === VOID ? '...' : truncated;
  transform = transform === VOID ? null : transform;
  buffer.append_jgojdo_k$(prefix);
  var count = 0;
  var inductionVariable = 0;
  var last = _this__u8e3s4.length;
  $l$loop: while (inductionVariable < last) {
    var element = _this__u8e3s4[inductionVariable];
    inductionVariable = inductionVariable + 1 | 0;
    count = count + 1 | 0;
    if (count > 1) {
      buffer.append_jgojdo_k$(separator);
    }
    if (limit < 0 || count <= limit) {
      appendElement(buffer, element, transform);
    } else
      break $l$loop;
  }
  if (limit >= 0 && count > limit) {
    buffer.append_jgojdo_k$(truncated);
  }
  buffer.append_jgojdo_k$(postfix);
  return buffer;
}
function contains_0(_this__u8e3s4, element) {
  return indexOf(_this__u8e3s4, element) >= 0;
}
function filterNotNull(_this__u8e3s4) {
  return filterNotNullTo(_this__u8e3s4, ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$());
}
function sum(_this__u8e3s4) {
  var sum = 0.0;
  var inductionVariable = 0;
  var last = _this__u8e3s4.length;
  while (inductionVariable < last) {
    var element = _this__u8e3s4[inductionVariable];
    inductionVariable = inductionVariable + 1 | 0;
    sum = sum + element;
  }
  return sum;
}
function getOrNull(_this__u8e3s4, index) {
  return (0 <= index ? index <= (_this__u8e3s4.length - 1 | 0) : false) ? _this__u8e3s4[index] : null;
}
function toSet(_this__u8e3s4) {
  switch (_this__u8e3s4.length) {
    case 0:
      return emptySet();
    case 1:
      return setOf(_this__u8e3s4[0]);
    default:
      return toCollection(_this__u8e3s4, LinkedHashSet.new_kotlin_collections_LinkedHashSet_wmub5z_k$(mapCapacity(_this__u8e3s4.length)));
  }
}
function filterNotNullTo(_this__u8e3s4, destination) {
  var inductionVariable = 0;
  var last = _this__u8e3s4.length;
  while (inductionVariable < last) {
    var element = _this__u8e3s4[inductionVariable];
    inductionVariable = inductionVariable + 1 | 0;
    if (!(element == null)) {
      destination.add_utx5q5_k$(element);
    }
  }
  return destination;
}
function toCollection(_this__u8e3s4, destination) {
  var inductionVariable = 0;
  var last = _this__u8e3s4.length;
  while (inductionVariable < last) {
    var item = _this__u8e3s4[inductionVariable];
    inductionVariable = inductionVariable + 1 | 0;
    destination.add_utx5q5_k$(item);
  }
  return destination;
}
function single(_this__u8e3s4) {
  var tmp;
  switch (_this__u8e3s4.length) {
    case 0:
      throw NoSuchElementException.new_kotlin_NoSuchElementException_eborbh_k$('Array is empty.');
    case 1:
      tmp = _this__u8e3s4[0];
      break;
    default:
      throw IllegalArgumentException.new_kotlin_IllegalArgumentException_sfqr8_k$('Array has more than one element.');
  }
  return tmp;
}
function getOrNull_0(_this__u8e3s4, index) {
  return (0 <= index ? index <= (_this__u8e3s4.length - 1 | 0) : false) ? _this__u8e3s4[index] : null;
}
function joinToString_0(_this__u8e3s4, separator, prefix, postfix, limit, truncated, transform) {
  separator = separator === VOID ? ', ' : separator;
  prefix = prefix === VOID ? '' : prefix;
  postfix = postfix === VOID ? '' : postfix;
  limit = limit === VOID ? -1 : limit;
  truncated = truncated === VOID ? '...' : truncated;
  transform = transform === VOID ? null : transform;
  return joinTo_0(_this__u8e3s4, StringBuilder.new_kotlin_text_StringBuilder_u46mrb_k$(), separator, prefix, postfix, limit, truncated, transform).toString();
}
function joinTo_0(_this__u8e3s4, buffer, separator, prefix, postfix, limit, truncated, transform) {
  separator = separator === VOID ? ', ' : separator;
  prefix = prefix === VOID ? '' : prefix;
  postfix = postfix === VOID ? '' : postfix;
  limit = limit === VOID ? -1 : limit;
  truncated = truncated === VOID ? '...' : truncated;
  transform = transform === VOID ? null : transform;
  buffer.append_jgojdo_k$(prefix);
  var count = 0;
  var _iterator__ex2g4s = _this__u8e3s4.iterator_jk1svi_k$();
  $l$loop: while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
    var element = _iterator__ex2g4s.next_20eer_k$();
    count = count + 1 | 0;
    if (count > 1) {
      buffer.append_jgojdo_k$(separator);
    }
    if (limit < 0 || count <= limit) {
      appendElement(buffer, element, transform);
    } else
      break $l$loop;
  }
  if (limit >= 0 && count > limit) {
    buffer.append_jgojdo_k$(truncated);
  }
  buffer.append_jgojdo_k$(postfix);
  return buffer;
}
function drop(_this__u8e3s4, n) {
  if (!(n >= 0)) {
    var message = 'Requested element count ' + n + ' is less than zero.';
    throw IllegalArgumentException.new_kotlin_IllegalArgumentException_sfqr8_k$(toString_1(message));
  }
  if (n === 0)
    return toList(_this__u8e3s4);
  var list;
  if (isInterface(_this__u8e3s4, Collection)) {
    var resultSize = _this__u8e3s4.get_size_woubt6_k$() - n | 0;
    if (resultSize <= 0)
      return emptyList();
    if (resultSize === 1)
      return listOf(last_0(_this__u8e3s4));
    list = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(resultSize);
    if (isInterface(_this__u8e3s4, KtList)) {
      if (isInterface(_this__u8e3s4, RandomAccess)) {
        var inductionVariable = n;
        var last = _this__u8e3s4.get_size_woubt6_k$();
        if (inductionVariable < last)
          do {
            var index = inductionVariable;
            inductionVariable = inductionVariable + 1 | 0;
            list.add_utx5q5_k$(_this__u8e3s4.get_c1px32_k$(index));
          }
           while (inductionVariable < last);
      } else {
        var _iterator__ex2g4s = _this__u8e3s4.listIterator_70e65o_k$(n);
        while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
          var item = _iterator__ex2g4s.next_20eer_k$();
          list.add_utx5q5_k$(item);
        }
      }
      return list;
    }
  } else {
    list = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
  }
  var count = 0;
  var _iterator__ex2g4s_0 = _this__u8e3s4.iterator_jk1svi_k$();
  while (_iterator__ex2g4s_0.hasNext_bitz1p_k$()) {
    var item_0 = _iterator__ex2g4s_0.next_20eer_k$();
    if (count >= n)
      list.add_utx5q5_k$(item_0);
    else {
      count = count + 1 | 0;
    }
  }
  return optimizeReadOnlyList(list);
}
function getOrNull_1(_this__u8e3s4, index) {
  return (0 <= index ? index < _this__u8e3s4.get_size_woubt6_k$() : false) ? _this__u8e3s4.get_c1px32_k$(index) : null;
}
function last(_this__u8e3s4) {
  if (_this__u8e3s4.isEmpty_y1axqb_k$())
    throw NoSuchElementException.new_kotlin_NoSuchElementException_eborbh_k$('List is empty.');
  return _this__u8e3s4.get_c1px32_k$(get_lastIndex_0(_this__u8e3s4));
}
function takeLast(_this__u8e3s4, n) {
  if (!(n >= 0)) {
    var message = 'Requested element count ' + n + ' is less than zero.';
    throw IllegalArgumentException.new_kotlin_IllegalArgumentException_sfqr8_k$(toString_1(message));
  }
  if (n === 0)
    return emptyList();
  var size = _this__u8e3s4.get_size_woubt6_k$();
  if (n >= size)
    return toList(_this__u8e3s4);
  if (n === 1)
    return listOf(last(_this__u8e3s4));
  var list = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(n);
  if (isInterface(_this__u8e3s4, RandomAccess)) {
    var inductionVariable = size - n | 0;
    if (inductionVariable < size)
      do {
        var index = inductionVariable;
        inductionVariable = inductionVariable + 1 | 0;
        list.add_utx5q5_k$(_this__u8e3s4.get_c1px32_k$(index));
      }
       while (inductionVariable < size);
  } else {
    var _iterator__ex2g4s = _this__u8e3s4.listIterator_70e65o_k$(size - n | 0);
    while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
      var item = _iterator__ex2g4s.next_20eer_k$();
      list.add_utx5q5_k$(item);
    }
  }
  return list;
}
function first(_this__u8e3s4) {
  if (_this__u8e3s4.isEmpty_y1axqb_k$())
    throw NoSuchElementException.new_kotlin_NoSuchElementException_eborbh_k$('List is empty.');
  return _this__u8e3s4.get_c1px32_k$(0);
}
function distinct(_this__u8e3s4) {
  return toList(toMutableSet(_this__u8e3s4));
}
function plus(_this__u8e3s4, element) {
  var result = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(_this__u8e3s4.get_size_woubt6_k$() + 1 | 0);
  result.addAll_h3ej1q_k$(_this__u8e3s4);
  result.add_utx5q5_k$(element);
  return result;
}
function plus_0(_this__u8e3s4, elements) {
  if (isInterface(elements, Collection)) {
    var result = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(_this__u8e3s4.get_size_woubt6_k$() + elements.get_size_woubt6_k$() | 0);
    result.addAll_h3ej1q_k$(_this__u8e3s4);
    result.addAll_h3ej1q_k$(elements);
    return result;
  } else {
    var result_0 = ArrayList.new_kotlin_collections_ArrayList_nk3udn_k$(_this__u8e3s4);
    addAll(result_0, elements);
    return result_0;
  }
}
function min(_this__u8e3s4) {
  var iterator = _this__u8e3s4.iterator_jk1svi_k$();
  if (!iterator.hasNext_bitz1p_k$())
    throw NoSuchElementException.new_kotlin_NoSuchElementException_wy3d4q_k$();
  var min = iterator.next_20eer_k$();
  while (iterator.hasNext_bitz1p_k$()) {
    var e = iterator.next_20eer_k$();
    var a = min;
    min = Math.min(a, e);
  }
  return min;
}
function max(_this__u8e3s4) {
  var iterator = _this__u8e3s4.iterator_jk1svi_k$();
  if (!iterator.hasNext_bitz1p_k$())
    throw NoSuchElementException.new_kotlin_NoSuchElementException_wy3d4q_k$();
  var max = iterator.next_20eer_k$();
  while (iterator.hasNext_bitz1p_k$()) {
    var e = iterator.next_20eer_k$();
    var a = max;
    max = Math.max(a, e);
  }
  return max;
}
function toList(_this__u8e3s4) {
  if (isInterface(_this__u8e3s4, Collection)) {
    var tmp;
    switch (_this__u8e3s4.get_size_woubt6_k$()) {
      case 0:
        tmp = emptyList();
        break;
      case 1:
        var tmp_0;
        if (isInterface(_this__u8e3s4, KtList)) {
          tmp_0 = _this__u8e3s4.get_c1px32_k$(0);
        } else {
          tmp_0 = _this__u8e3s4.iterator_jk1svi_k$().next_20eer_k$();
        }

        tmp = listOf(tmp_0);
        break;
      default:
        tmp = toMutableList(_this__u8e3s4);
        break;
    }
    return tmp;
  }
  return optimizeReadOnlyList(toMutableList_0(_this__u8e3s4));
}
function reversed(_this__u8e3s4) {
  var tmp;
  if (isInterface(_this__u8e3s4, Collection)) {
    tmp = _this__u8e3s4.get_size_woubt6_k$() <= 1;
  } else {
    tmp = false;
  }
  if (tmp)
    return toList(_this__u8e3s4);
  var list = toMutableList_0(_this__u8e3s4);
  reverse(list);
  return list;
}
function sum_0(_this__u8e3s4) {
  var sum = 0.0;
  var _iterator__ex2g4s = _this__u8e3s4.iterator_jk1svi_k$();
  while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
    var element = _iterator__ex2g4s.next_20eer_k$();
    sum = sum + element;
  }
  return sum;
}
function lastOrNull(_this__u8e3s4) {
  return _this__u8e3s4.isEmpty_y1axqb_k$() ? null : _this__u8e3s4.get_c1px32_k$(_this__u8e3s4.get_size_woubt6_k$() - 1 | 0);
}
function take(_this__u8e3s4, n) {
  if (!(n >= 0)) {
    var message = 'Requested element count ' + n + ' is less than zero.';
    throw IllegalArgumentException.new_kotlin_IllegalArgumentException_sfqr8_k$(toString_1(message));
  }
  if (n === 0)
    return emptyList();
  if (isInterface(_this__u8e3s4, Collection)) {
    if (n >= _this__u8e3s4.get_size_woubt6_k$())
      return toList(_this__u8e3s4);
    if (n === 1)
      return listOf(first_0(_this__u8e3s4));
  }
  var count = 0;
  var list = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(n);
  var _iterator__ex2g4s = _this__u8e3s4.iterator_jk1svi_k$();
  $l$loop: while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
    var item = _iterator__ex2g4s.next_20eer_k$();
    list.add_utx5q5_k$(item);
    count = count + 1 | 0;
    if (count === n)
      break $l$loop;
  }
  return optimizeReadOnlyList(list);
}
function min_0(_this__u8e3s4) {
  var iterator = _this__u8e3s4.iterator_jk1svi_k$();
  if (!iterator.hasNext_bitz1p_k$())
    throw NoSuchElementException.new_kotlin_NoSuchElementException_wy3d4q_k$();
  var min = iterator.next_20eer_k$();
  while (iterator.hasNext_bitz1p_k$()) {
    var e = iterator.next_20eer_k$();
    var a = min;
    min = Math.min(a, e);
  }
  return min;
}
function max_0(_this__u8e3s4) {
  var iterator = _this__u8e3s4.iterator_jk1svi_k$();
  if (!iterator.hasNext_bitz1p_k$())
    throw NoSuchElementException.new_kotlin_NoSuchElementException_wy3d4q_k$();
  var max = iterator.next_20eer_k$();
  while (iterator.hasNext_bitz1p_k$()) {
    var e = iterator.next_20eer_k$();
    var a = max;
    max = Math.max(a, e);
  }
  return max;
}
function firstOrNull(_this__u8e3s4) {
  return _this__u8e3s4.isEmpty_y1axqb_k$() ? null : _this__u8e3s4.get_c1px32_k$(0);
}
function singleOrNull(_this__u8e3s4) {
  return _this__u8e3s4.get_size_woubt6_k$() === 1 ? _this__u8e3s4.get_c1px32_k$(0) : null;
}
function toSet_0(_this__u8e3s4) {
  if (isInterface(_this__u8e3s4, Collection)) {
    var tmp;
    switch (_this__u8e3s4.get_size_woubt6_k$()) {
      case 0:
        tmp = emptySet();
        break;
      case 1:
        var tmp_0;
        if (isInterface(_this__u8e3s4, KtList)) {
          tmp_0 = _this__u8e3s4.get_c1px32_k$(0);
        } else {
          tmp_0 = _this__u8e3s4.iterator_jk1svi_k$().next_20eer_k$();
        }

        tmp = setOf(tmp_0);
        break;
      default:
        tmp = toCollection_0(_this__u8e3s4, LinkedHashSet.new_kotlin_collections_LinkedHashSet_wmub5z_k$(mapCapacity(_this__u8e3s4.get_size_woubt6_k$())));
        break;
    }
    return tmp;
  }
  return optimizeReadOnlySet(toCollection_0(_this__u8e3s4, LinkedHashSet.new_kotlin_collections_LinkedHashSet_ahyf7j_k$()));
}
function minus(_this__u8e3s4, elements) {
  var other = convertToListIfNotCollection(elements);
  if (other.isEmpty_y1axqb_k$())
    return toList(_this__u8e3s4);
  var destination = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
  var _iterator__ex2g4s = _this__u8e3s4.iterator_jk1svi_k$();
  while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
    var element = _iterator__ex2g4s.next_20eer_k$();
    if (!other.contains_aljjnj_k$(element)) {
      destination.add_utx5q5_k$(element);
    }
  }
  return destination;
}
function slice(_this__u8e3s4, indices) {
  var size = collectionSizeOrDefault(indices, 10);
  if (size === 0)
    return emptyList();
  var list = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(size);
  var _iterator__ex2g4s = indices.iterator_jk1svi_k$();
  while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
    var index = _iterator__ex2g4s.next_20eer_k$();
    list.add_utx5q5_k$(_this__u8e3s4.get_c1px32_k$(index));
  }
  return list;
}
function withIndex(_this__u8e3s4) {
  return new IndexingIterable(withIndex$lambda(_this__u8e3s4));
}
function zip(_this__u8e3s4, other) {
  var first = _this__u8e3s4.iterator_jk1svi_k$();
  var second = other.iterator_jk1svi_k$();
  var tmp0 = collectionSizeOrDefault(_this__u8e3s4, 10);
  var b = collectionSizeOrDefault(other, 10);
  var tmp$ret$1 = Math.min(tmp0, b);
  var list = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(tmp$ret$1);
  while (first.hasNext_bitz1p_k$() && second.hasNext_bitz1p_k$()) {
    var tmp0_0 = first.next_20eer_k$();
    var t2 = second.next_20eer_k$();
    var tmp$ret$2 = to(tmp0_0, t2);
    list.add_utx5q5_k$(tmp$ret$2);
  }
  return list;
}
function dropLast(_this__u8e3s4, n) {
  if (!(n >= 0)) {
    var message = 'Requested element count ' + n + ' is less than zero.';
    throw IllegalArgumentException.new_kotlin_IllegalArgumentException_sfqr8_k$(toString_1(message));
  }
  return take(_this__u8e3s4, coerceAtLeast(_this__u8e3s4.get_size_woubt6_k$() - n | 0, 0));
}
function asSequence(_this__u8e3s4) {
  return new asSequence$$inlined$Sequence$1(_this__u8e3s4);
}
function minOrNull(_this__u8e3s4) {
  var iterator = _this__u8e3s4.iterator_jk1svi_k$();
  if (!iterator.hasNext_bitz1p_k$())
    return null;
  var min = iterator.next_20eer_k$();
  while (iterator.hasNext_bitz1p_k$()) {
    var e = iterator.next_20eer_k$();
    var a = min;
    min = Math.min(a, e);
  }
  return min;
}
function contains_1(_this__u8e3s4, element) {
  if (isInterface(_this__u8e3s4, Collection))
    return _this__u8e3s4.contains_aljjnj_k$(element);
  return indexOf_0(_this__u8e3s4, element) >= 0;
}
function minOrNull_0(_this__u8e3s4) {
  var iterator = _this__u8e3s4.iterator_jk1svi_k$();
  if (!iterator.hasNext_bitz1p_k$())
    return null;
  var min = iterator.next_20eer_k$();
  while (iterator.hasNext_bitz1p_k$()) {
    var e = iterator.next_20eer_k$();
    var a = min;
    min = Math.min(a, e);
  }
  return min;
}
function zipWithNext(_this__u8e3s4) {
  var tmp$ret$0;
  $l$block: {
    var iterator = _this__u8e3s4.iterator_jk1svi_k$();
    if (!iterator.hasNext_bitz1p_k$()) {
      tmp$ret$0 = emptyList();
      break $l$block;
    }
    var result = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
    var current = iterator.next_20eer_k$();
    while (iterator.hasNext_bitz1p_k$()) {
      var next = iterator.next_20eer_k$();
      var a = current;
      var tmp$ret$2 = to(a, next);
      result.add_utx5q5_k$(tmp$ret$2);
      current = next;
    }
    tmp$ret$0 = result;
  }
  return tmp$ret$0;
}
function toCollection_0(_this__u8e3s4, destination) {
  var _iterator__ex2g4s = _this__u8e3s4.iterator_jk1svi_k$();
  while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
    var item = _iterator__ex2g4s.next_20eer_k$();
    destination.add_utx5q5_k$(item);
  }
  return destination;
}
function last_0(_this__u8e3s4) {
  if (isInterface(_this__u8e3s4, KtList))
    return last(_this__u8e3s4);
  else {
    var iterator = _this__u8e3s4.iterator_jk1svi_k$();
    if (!iterator.hasNext_bitz1p_k$())
      throw NoSuchElementException.new_kotlin_NoSuchElementException_eborbh_k$('Collection is empty.');
    var last_0 = iterator.next_20eer_k$();
    while (iterator.hasNext_bitz1p_k$())
      last_0 = iterator.next_20eer_k$();
    return last_0;
  }
}
function toMutableSet(_this__u8e3s4) {
  var tmp;
  if (isInterface(_this__u8e3s4, Collection)) {
    tmp = LinkedHashSet.new_kotlin_collections_LinkedHashSet_vuym41_k$(_this__u8e3s4);
  } else {
    tmp = toCollection_0(_this__u8e3s4, LinkedHashSet.new_kotlin_collections_LinkedHashSet_ahyf7j_k$());
  }
  return tmp;
}
function toMutableList(_this__u8e3s4) {
  return ArrayList.new_kotlin_collections_ArrayList_nk3udn_k$(_this__u8e3s4);
}
function toMutableList_0(_this__u8e3s4) {
  if (isInterface(_this__u8e3s4, Collection))
    return toMutableList(_this__u8e3s4);
  return toCollection_0(_this__u8e3s4, ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$());
}
function sortedWith(_this__u8e3s4, comparator) {
  if (isInterface(_this__u8e3s4, Collection)) {
    if (_this__u8e3s4.get_size_woubt6_k$() <= 1)
      return toList(_this__u8e3s4);
    var tmp = copyToArray(_this__u8e3s4);
    var this_0 = isArray(tmp) ? tmp : THROW_CCE();
    sortWith(this_0, comparator);
    return asList(this_0);
  }
  var this_1 = toMutableList_0(_this__u8e3s4);
  sortWith_0(this_1, comparator);
  return this_1;
}
function first_0(_this__u8e3s4) {
  if (isInterface(_this__u8e3s4, KtList))
    return first(_this__u8e3s4);
  else {
    var iterator = _this__u8e3s4.iterator_jk1svi_k$();
    if (!iterator.hasNext_bitz1p_k$())
      throw NoSuchElementException.new_kotlin_NoSuchElementException_eborbh_k$('Collection is empty.');
    return iterator.next_20eer_k$();
  }
}
function indexOf_0(_this__u8e3s4, element) {
  if (isInterface(_this__u8e3s4, KtList))
    return _this__u8e3s4.indexOf_si1fv9_k$(element);
  var index = 0;
  var _iterator__ex2g4s = _this__u8e3s4.iterator_jk1svi_k$();
  while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
    var item = _iterator__ex2g4s.next_20eer_k$();
    checkIndexOverflow(index);
    if (equals(element, item))
      return index;
    index = index + 1 | 0;
  }
  return -1;
}
function withIndex$lambda($this_withIndex) {
  return () => $this_withIndex.iterator_jk1svi_k$();
}
function until(_this__u8e3s4, to) {
  if (to <= -2147483648)
    return Companion_getInstance_9().EMPTY_1;
  return numberRangeToNumber(_this__u8e3s4, to - 1 | 0);
}
function downTo(_this__u8e3s4, to) {
  return Companion_instance_10.fromClosedRange_y6bqsv_k$(_this__u8e3s4, to, -1);
}
function coerceAtMost(_this__u8e3s4, maximumValue) {
  return _this__u8e3s4 > maximumValue ? maximumValue : _this__u8e3s4;
}
function coerceAtLeast(_this__u8e3s4, minimumValue) {
  return _this__u8e3s4 < minimumValue ? minimumValue : _this__u8e3s4;
}
function step(_this__u8e3s4, step) {
  checkStepIsPositive(step > 0, step);
  return Companion_instance_10.fromClosedRange_y6bqsv_k$(_this__u8e3s4.first_1, _this__u8e3s4.last_1, _this__u8e3s4.step_1 > 0 ? step : -step | 0);
}
function coerceIn(_this__u8e3s4, minimumValue, maximumValue) {
  if (minimumValue > maximumValue)
    throw IllegalArgumentException.new_kotlin_IllegalArgumentException_sfqr8_k$('Cannot coerce value to an empty range: maximum ' + maximumValue + ' is less than minimum ' + minimumValue + '.');
  if (_this__u8e3s4 < minimumValue)
    return minimumValue;
  if (_this__u8e3s4 > maximumValue)
    return maximumValue;
  return _this__u8e3s4;
}
function coerceAtLeast_0(_this__u8e3s4, minimumValue) {
  return _this__u8e3s4 < minimumValue ? minimumValue : _this__u8e3s4;
}
function coerceIn_0(_this__u8e3s4, minimumValue, maximumValue) {
  if (minimumValue > maximumValue)
    throw IllegalArgumentException.new_kotlin_IllegalArgumentException_sfqr8_k$('Cannot coerce value to an empty range: maximum ' + maximumValue + ' is less than minimum ' + minimumValue + '.');
  if (_this__u8e3s4 < minimumValue)
    return minimumValue;
  if (_this__u8e3s4 > maximumValue)
    return maximumValue;
  return _this__u8e3s4;
}
function coerceIn_1(_this__u8e3s4, minimumValue, maximumValue) {
  if (compare(minimumValue, maximumValue) > 0)
    throw IllegalArgumentException.new_kotlin_IllegalArgumentException_sfqr8_k$('Cannot coerce value to an empty range: maximum ' + maximumValue.toString() + ' is less than minimum ' + minimumValue.toString() + '.');
  if (compare(_this__u8e3s4, minimumValue) < 0)
    return minimumValue;
  if (compare(_this__u8e3s4, maximumValue) > 0)
    return maximumValue;
  return _this__u8e3s4;
}
function coerceAtMost_0(_this__u8e3s4, maximumValue) {
  return compare(_this__u8e3s4, maximumValue) > 0 ? maximumValue : _this__u8e3s4;
}
function coerceIn_2(_this__u8e3s4, range) {
  if (range.isEmpty_y1axqb_k$())
    throw IllegalArgumentException.new_kotlin_IllegalArgumentException_sfqr8_k$('Cannot coerce value to an empty range: ' + toString_1(range) + '.');
  return range.lessThanOrEquals_r7k2jg_k$(_this__u8e3s4, range.get_start_iypx6h_k$()) && !range.lessThanOrEquals_r7k2jg_k$(range.get_start_iypx6h_k$(), _this__u8e3s4) ? range.get_start_iypx6h_k$() : range.lessThanOrEquals_r7k2jg_k$(range.get_endInclusive_r07xpi_k$(), _this__u8e3s4) && !range.lessThanOrEquals_r7k2jg_k$(_this__u8e3s4, range.get_endInclusive_r07xpi_k$()) ? range.get_endInclusive_r07xpi_k$() : _this__u8e3s4;
}
function coerceIn_3(_this__u8e3s4, minimumValue, maximumValue) {
  if (minimumValue > maximumValue)
    throw IllegalArgumentException.new_kotlin_IllegalArgumentException_sfqr8_k$('Cannot coerce value to an empty range: maximum ' + maximumValue + ' is less than minimum ' + minimumValue + '.');
  if (_this__u8e3s4 < minimumValue)
    return minimumValue;
  if (_this__u8e3s4 > maximumValue)
    return maximumValue;
  return _this__u8e3s4;
}
function takeWhile(_this__u8e3s4, predicate) {
  return new TakeWhileSequence(_this__u8e3s4, predicate);
}
function plus_1(_this__u8e3s4, elements) {
  var tmp0_safe_receiver = collectionSizeOrNull(elements);
  var tmp;
  if (tmp0_safe_receiver == null) {
    tmp = null;
  } else {
    tmp = _this__u8e3s4.get_size_woubt6_k$() + tmp0_safe_receiver | 0;
  }
  var tmp1_elvis_lhs = tmp;
  var result = LinkedHashSet.new_kotlin_collections_LinkedHashSet_wmub5z_k$(mapCapacity(tmp1_elvis_lhs == null ? imul_0(_this__u8e3s4.get_size_woubt6_k$(), 2) : tmp1_elvis_lhs));
  result.addAll_h3ej1q_k$(_this__u8e3s4);
  addAll(result, elements);
  return result;
}
function firstOrNull_0(_this__u8e3s4) {
  var tmp;
  if (charSequenceLength(_this__u8e3s4) === 0) {
    tmp = null;
  } else {
    tmp = charSequenceGet(_this__u8e3s4, 0);
  }
  return tmp;
}
function take_0(_this__u8e3s4, n) {
  if (!(n >= 0)) {
    var message = 'Requested character count ' + n + ' is less than zero.';
    throw IllegalArgumentException.new_kotlin_IllegalArgumentException_sfqr8_k$(toString_1(message));
  }
  return substring(_this__u8e3s4, 0, coerceAtMost(n, _this__u8e3s4.length));
}
function drop_0(_this__u8e3s4, n) {
  if (!(n >= 0)) {
    var message = 'Requested character count ' + n + ' is less than zero.';
    throw IllegalArgumentException.new_kotlin_IllegalArgumentException_sfqr8_k$(toString_1(message));
  }
  return substring_0(_this__u8e3s4, coerceAtMost(n, _this__u8e3s4.length));
}
function dropLast_0(_this__u8e3s4, n) {
  if (!(n >= 0)) {
    var message = 'Requested character count ' + n + ' is less than zero.';
    throw IllegalArgumentException.new_kotlin_IllegalArgumentException_sfqr8_k$(toString_1(message));
  }
  return take_0(_this__u8e3s4, coerceAtLeast(_this__u8e3s4.length - n | 0, 0));
}
function _Char___init__impl__6a9atx(value) {
  return value;
}
function _get_value__a43j40($this) {
  return $this;
}
function _Char___init__impl__6a9atx_0(code) {
  var tmp$ret$0 = _UShort___get_data__impl__g0245(code) & 65535;
  return _Char___init__impl__6a9atx(tmp$ret$0);
}
function Char__compareTo_impl_ypi4mb($this, other) {
  return _get_value__a43j40($this) - _get_value__a43j40(other) | 0;
}
function Char__compareTo_impl_ypi4mb_0($this, other) {
  return Char__compareTo_impl_ypi4mb($this.value_1, other instanceof Char ? other.value_1 : THROW_CCE());
}
function Char__minus_impl_a2frrh($this, other) {
  return _get_value__a43j40($this) - _get_value__a43j40(other) | 0;
}
function Char__toInt_impl_vasixd($this) {
  return _get_value__a43j40($this);
}
function toString($this) {
  return String.fromCharCode(_get_value__a43j40($this));
}
function Char__equals_impl_x6719k($this, other) {
  if (!(other instanceof Char))
    return false;
  return _get_value__a43j40($this) === _get_value__a43j40(other.value_1);
}
function Char__hashCode_impl_otmys($this) {
  return _get_value__a43j40($this);
}
var Companion_instance;
function Companion_getInstance() {
  if (Companion_instance === VOID)
    new Companion();
  return Companion_instance;
}
var Companion_instance_0;
function Companion_getInstance_0() {
  return Companion_instance_0;
}
function toString_0(_this__u8e3s4) {
  var tmp1_elvis_lhs = _this__u8e3s4 == null ? null : toString_1(_this__u8e3s4);
  return tmp1_elvis_lhs == null ? 'null' : tmp1_elvis_lhs;
}
var Companion_instance_1;
function Companion_getInstance_1() {
  if (Companion_instance_1 === VOID)
    new Companion_1();
  return Companion_instance_1;
}
function abs(_this__u8e3s4) {
  var tmp;
  if (_this__u8e3s4 < 0) {
    tmp = -_this__u8e3s4;
  } else {
    tmp = _this__u8e3s4;
  }
  return tmp;
}
function booleanArray(size) {
  var tmp0 = 'BooleanArray';
  var array = fillArrayVal(Array(size), false);
  array.$type$ = tmp0;
  return array;
}
function fillArrayVal(array, initValue) {
  var inductionVariable = 0;
  var last = array.length - 1 | 0;
  if (inductionVariable <= last)
    do {
      var i = inductionVariable;
      inductionVariable = inductionVariable + 1 | 0;
      array[i] = initValue;
    }
     while (!(i === last));
  return array;
}
function charArrayOf(arr) {
  var tmp0 = 'CharArray';
  var array = new Uint16Array(arr);
  array.$type$ = tmp0;
  return array;
}
function get_buf() {
  _init_properties_bitUtils_kt__nfcg4k();
  return buf;
}
var buf;
function get_bufFloat64() {
  _init_properties_bitUtils_kt__nfcg4k();
  return bufFloat64;
}
var bufFloat64;
var bufFloat32;
function get_bufInt32() {
  _init_properties_bitUtils_kt__nfcg4k();
  return bufInt32;
}
var bufInt32;
function get_lowIndex() {
  _init_properties_bitUtils_kt__nfcg4k();
  return lowIndex;
}
var lowIndex;
function get_highIndex() {
  _init_properties_bitUtils_kt__nfcg4k();
  return highIndex;
}
var highIndex;
function getNumberHashCode(obj) {
  _init_properties_bitUtils_kt__nfcg4k();
  if ((obj | 0) === obj) {
    return numberToInt(obj);
  }
  get_bufFloat64()[0] = obj;
  return imul_0(get_bufInt32()[get_highIndex()], 31) + get_bufInt32()[get_lowIndex()] | 0;
}
var properties_initialized_bitUtils_kt_i2bo3e;
function _init_properties_bitUtils_kt__nfcg4k() {
  if (!properties_initialized_bitUtils_kt_i2bo3e) {
    properties_initialized_bitUtils_kt_i2bo3e = true;
    buf = new ArrayBuffer(8);
    bufFloat64 = new Float64Array(get_buf());
    bufFloat32 = new Float32Array(get_buf());
    bufInt32 = new Int32Array(get_buf());
    get_bufFloat64()[0] = -1.0;
    lowIndex = !(get_bufInt32()[0] === 0) ? 1 : 0;
    highIndex = 1 - get_lowIndex() | 0;
  }
}
function get_ZERO() {
  _init_properties_boxedLong_kt__v24qrw();
  return ZERO;
}
var ZERO;
function get_ONE() {
  _init_properties_boxedLong_kt__v24qrw();
  return ONE;
}
var ONE;
function get_NEG_ONE() {
  _init_properties_boxedLong_kt__v24qrw();
  return NEG_ONE;
}
var NEG_ONE;
function get_MAX_VALUE() {
  _init_properties_boxedLong_kt__v24qrw();
  return MAX_VALUE;
}
var MAX_VALUE;
function get_MIN_VALUE() {
  _init_properties_boxedLong_kt__v24qrw();
  return MIN_VALUE;
}
var MIN_VALUE;
function get_TWO_PWR_24_() {
  _init_properties_boxedLong_kt__v24qrw();
  return TWO_PWR_24_;
}
var TWO_PWR_24_;
var longArrayClass;
function compare(_this__u8e3s4, other) {
  _init_properties_boxedLong_kt__v24qrw();
  if (equalsLong(_this__u8e3s4, other)) {
    return 0;
  }
  var thisNeg = isNegative(_this__u8e3s4);
  var otherNeg = isNegative(other);
  return thisNeg && !otherNeg ? -1 : !thisNeg && otherNeg ? 1 : isNegative(subtract(_this__u8e3s4, other)) ? -1 : 1;
}
function convertToInt(_this__u8e3s4) {
  _init_properties_boxedLong_kt__v24qrw();
  return _this__u8e3s4.low_1;
}
function toNumber(_this__u8e3s4) {
  _init_properties_boxedLong_kt__v24qrw();
  return _this__u8e3s4.high_1 * 4.294967296E9 + getLowBitsUnsigned(_this__u8e3s4);
}
function toStringImpl(_this__u8e3s4, radix) {
  _init_properties_boxedLong_kt__v24qrw();
  if (isZero(_this__u8e3s4)) {
    return '0';
  }
  if (isNegative(_this__u8e3s4)) {
    if (equalsLong(_this__u8e3s4, get_MIN_VALUE())) {
      var radixLong = fromInt(radix);
      var div = divide(_this__u8e3s4, radixLong);
      var rem = convertToInt(subtract(multiply(div, radixLong), _this__u8e3s4));
      var tmp = toStringImpl(div, radix);
      return tmp + rem.toString(radix);
    } else {
      return '-' + toStringImpl(negate(_this__u8e3s4), radix);
    }
  }
  var digitsPerTime = radix === 2 ? 31 : radix <= 10 ? 9 : radix <= 21 ? 7 : radix <= 35 ? 6 : 5;
  var radixToPower = fromNumber(Math.pow(radix, digitsPerTime));
  var rem_0 = _this__u8e3s4;
  var result = '';
  while (true) {
    var remDiv = divide(rem_0, radixToPower);
    var intval = convertToInt(subtract(rem_0, multiply(remDiv, radixToPower)));
    var digits = intval.toString(radix);
    rem_0 = remDiv;
    if (isZero(rem_0)) {
      return digits + result;
    } else {
      while (digits.length < digitsPerTime) {
        digits = '0' + digits;
      }
      result = digits + result;
    }
  }
}
function equalsLong(_this__u8e3s4, other) {
  _init_properties_boxedLong_kt__v24qrw();
  return _this__u8e3s4.high_1 === other.high_1 && _this__u8e3s4.low_1 === other.low_1;
}
function hashCode(l) {
  _init_properties_boxedLong_kt__v24qrw();
  return l.low_1 ^ l.high_1;
}
function fromInt(value) {
  _init_properties_boxedLong_kt__v24qrw();
  return new Long(value, value < 0 ? -1 : 0);
}
function isNegative(_this__u8e3s4) {
  _init_properties_boxedLong_kt__v24qrw();
  return _this__u8e3s4.high_1 < 0;
}
function subtract(_this__u8e3s4, other) {
  _init_properties_boxedLong_kt__v24qrw();
  return add(_this__u8e3s4, negate(other));
}
function getLowBitsUnsigned(_this__u8e3s4) {
  _init_properties_boxedLong_kt__v24qrw();
  return _this__u8e3s4.low_1 >= 0 ? _this__u8e3s4.low_1 : 4.294967296E9 + _this__u8e3s4.low_1;
}
function isZero(_this__u8e3s4) {
  _init_properties_boxedLong_kt__v24qrw();
  return _this__u8e3s4.high_1 === 0 && _this__u8e3s4.low_1 === 0;
}
function multiply(_this__u8e3s4, other) {
  _init_properties_boxedLong_kt__v24qrw();
  if (isZero(_this__u8e3s4)) {
    return get_ZERO();
  } else if (isZero(other)) {
    return get_ZERO();
  }
  if (equalsLong(_this__u8e3s4, get_MIN_VALUE())) {
    return isOdd(other) ? get_MIN_VALUE() : get_ZERO();
  } else if (equalsLong(other, get_MIN_VALUE())) {
    return isOdd(_this__u8e3s4) ? get_MIN_VALUE() : get_ZERO();
  }
  if (isNegative(_this__u8e3s4)) {
    var tmp;
    if (isNegative(other)) {
      tmp = multiply(negate(_this__u8e3s4), negate(other));
    } else {
      tmp = negate(multiply(negate(_this__u8e3s4), other));
    }
    return tmp;
  } else if (isNegative(other)) {
    return negate(multiply(_this__u8e3s4, negate(other)));
  }
  if (lessThan(_this__u8e3s4, get_TWO_PWR_24_()) && lessThan(other, get_TWO_PWR_24_())) {
    return fromNumber(toNumber(_this__u8e3s4) * toNumber(other));
  }
  var a48 = _this__u8e3s4.high_1 >>> 16 | 0;
  var a32 = _this__u8e3s4.high_1 & 65535;
  var a16 = _this__u8e3s4.low_1 >>> 16 | 0;
  var a00 = _this__u8e3s4.low_1 & 65535;
  var b48 = other.high_1 >>> 16 | 0;
  var b32 = other.high_1 & 65535;
  var b16 = other.low_1 >>> 16 | 0;
  var b00 = other.low_1 & 65535;
  var c48 = 0;
  var c32 = 0;
  var c16 = 0;
  var c00 = 0;
  c00 = c00 + imul_0(a00, b00) | 0;
  c16 = c16 + (c00 >>> 16 | 0) | 0;
  c00 = c00 & 65535;
  c16 = c16 + imul_0(a16, b00) | 0;
  c32 = c32 + (c16 >>> 16 | 0) | 0;
  c16 = c16 & 65535;
  c16 = c16 + imul_0(a00, b16) | 0;
  c32 = c32 + (c16 >>> 16 | 0) | 0;
  c16 = c16 & 65535;
  c32 = c32 + imul_0(a32, b00) | 0;
  c48 = c48 + (c32 >>> 16 | 0) | 0;
  c32 = c32 & 65535;
  c32 = c32 + imul_0(a16, b16) | 0;
  c48 = c48 + (c32 >>> 16 | 0) | 0;
  c32 = c32 & 65535;
  c32 = c32 + imul_0(a00, b32) | 0;
  c48 = c48 + (c32 >>> 16 | 0) | 0;
  c32 = c32 & 65535;
  c48 = c48 + (((imul_0(a48, b00) + imul_0(a32, b16) | 0) + imul_0(a16, b32) | 0) + imul_0(a00, b48) | 0) | 0;
  c48 = c48 & 65535;
  return new Long(c16 << 16 | c00, c48 << 16 | c32);
}
function negate(_this__u8e3s4) {
  _init_properties_boxedLong_kt__v24qrw();
  return add(invert(_this__u8e3s4), new Long(1, 0));
}
function fromNumber(value) {
  _init_properties_boxedLong_kt__v24qrw();
  if (isNaN_0(value)) {
    return get_ZERO();
  } else if (value <= -9.223372036854776E18) {
    return get_MIN_VALUE();
  } else if (value + 1 >= 9.223372036854776E18) {
    return get_MAX_VALUE();
  } else if (value < 0) {
    return negate(fromNumber(-value));
  } else {
    var twoPwr32 = 4.294967296E9;
    var tmp = value % twoPwr32 | 0;
    var tmp$ret$1 = value / twoPwr32 | 0;
    return new Long(tmp, tmp$ret$1);
  }
}
function add(_this__u8e3s4, other) {
  _init_properties_boxedLong_kt__v24qrw();
  var a48 = _this__u8e3s4.high_1 >>> 16 | 0;
  var a32 = _this__u8e3s4.high_1 & 65535;
  var a16 = _this__u8e3s4.low_1 >>> 16 | 0;
  var a00 = _this__u8e3s4.low_1 & 65535;
  var b48 = other.high_1 >>> 16 | 0;
  var b32 = other.high_1 & 65535;
  var b16 = other.low_1 >>> 16 | 0;
  var b00 = other.low_1 & 65535;
  var c48 = 0;
  var c32 = 0;
  var c16 = 0;
  var c00 = 0;
  c00 = c00 + (a00 + b00 | 0) | 0;
  c16 = c16 + (c00 >>> 16 | 0) | 0;
  c00 = c00 & 65535;
  c16 = c16 + (a16 + b16 | 0) | 0;
  c32 = c32 + (c16 >>> 16 | 0) | 0;
  c16 = c16 & 65535;
  c32 = c32 + (a32 + b32 | 0) | 0;
  c48 = c48 + (c32 >>> 16 | 0) | 0;
  c32 = c32 & 65535;
  c48 = c48 + (a48 + b48 | 0) | 0;
  c48 = c48 & 65535;
  return new Long(c16 << 16 | c00, c48 << 16 | c32);
}
function isOdd(_this__u8e3s4) {
  _init_properties_boxedLong_kt__v24qrw();
  return (_this__u8e3s4.low_1 & 1) === 1;
}
function lessThan(_this__u8e3s4, other) {
  _init_properties_boxedLong_kt__v24qrw();
  return compare(_this__u8e3s4, other) < 0;
}
function invert(_this__u8e3s4) {
  _init_properties_boxedLong_kt__v24qrw();
  return new Long(~_this__u8e3s4.low_1, ~_this__u8e3s4.high_1);
}
function divide(_this__u8e3s4, other) {
  _init_properties_boxedLong_kt__v24qrw();
  if (isZero(other)) {
    throw Exception.new_kotlin_Exception_hsqbop_k$('division by zero');
  } else if (isZero(_this__u8e3s4)) {
    return get_ZERO();
  }
  if (equalsLong(_this__u8e3s4, get_MIN_VALUE())) {
    if (equalsLong(other, get_ONE()) || equalsLong(other, get_NEG_ONE())) {
      return get_MIN_VALUE();
    } else if (equalsLong(other, get_MIN_VALUE())) {
      return get_ONE();
    } else {
      var halfThis = shiftRight(_this__u8e3s4, 1);
      var approx = shiftLeft(divide(halfThis, other), 1);
      if (equalsLong(approx, get_ZERO())) {
        return isNegative(other) ? get_ONE() : get_NEG_ONE();
      } else {
        var rem = subtract(_this__u8e3s4, multiply(other, approx));
        return add(approx, divide(rem, other));
      }
    }
  } else if (equalsLong(other, get_MIN_VALUE())) {
    return get_ZERO();
  }
  if (isNegative(_this__u8e3s4)) {
    var tmp;
    if (isNegative(other)) {
      tmp = divide(negate(_this__u8e3s4), negate(other));
    } else {
      tmp = negate(divide(negate(_this__u8e3s4), other));
    }
    return tmp;
  } else if (isNegative(other)) {
    return negate(divide(_this__u8e3s4, negate(other)));
  }
  var res = get_ZERO();
  var rem_0 = _this__u8e3s4;
  while (greaterThanOrEqual(rem_0, other)) {
    var approxDouble = toNumber(rem_0) / toNumber(other);
    var approx2 = Math.max(1.0, Math.floor(approxDouble));
    var log2 = Math.ceil(Math.log(approx2) / Math.LN2);
    var delta = log2 <= 48 ? 1.0 : Math.pow(2.0, log2 - 48);
    var approxRes = fromNumber(approx2);
    var approxRem = multiply(approxRes, other);
    while (isNegative(approxRem) || greaterThan(approxRem, rem_0)) {
      approx2 = approx2 - delta;
      approxRes = fromNumber(approx2);
      approxRem = multiply(approxRes, other);
    }
    if (isZero(approxRes)) {
      approxRes = get_ONE();
    }
    res = add(res, approxRes);
    rem_0 = subtract(rem_0, approxRem);
  }
  return res;
}
function shiftRight(_this__u8e3s4, numBits) {
  _init_properties_boxedLong_kt__v24qrw();
  var numBits_0 = numBits & 63;
  if (numBits_0 === 0) {
    return _this__u8e3s4;
  } else {
    if (numBits_0 < 32) {
      return new Long(_this__u8e3s4.low_1 >>> numBits_0 | 0 | _this__u8e3s4.high_1 << (32 - numBits_0 | 0), _this__u8e3s4.high_1 >> numBits_0);
    } else {
      return new Long(_this__u8e3s4.high_1 >> (numBits_0 - 32 | 0), _this__u8e3s4.high_1 >= 0 ? 0 : -1);
    }
  }
}
function shiftLeft(_this__u8e3s4, numBits) {
  _init_properties_boxedLong_kt__v24qrw();
  var numBits_0 = numBits & 63;
  if (numBits_0 === 0) {
    return _this__u8e3s4;
  } else {
    if (numBits_0 < 32) {
      return new Long(_this__u8e3s4.low_1 << numBits_0, _this__u8e3s4.high_1 << numBits_0 | (_this__u8e3s4.low_1 >>> (32 - numBits_0 | 0) | 0));
    } else {
      return new Long(0, _this__u8e3s4.low_1 << (numBits_0 - 32 | 0));
    }
  }
}
function greaterThan(_this__u8e3s4, other) {
  _init_properties_boxedLong_kt__v24qrw();
  return compare(_this__u8e3s4, other) > 0;
}
function greaterThanOrEqual(_this__u8e3s4, other) {
  _init_properties_boxedLong_kt__v24qrw();
  return compare(_this__u8e3s4, other) >= 0;
}
function modulo(_this__u8e3s4, other) {
  _init_properties_boxedLong_kt__v24qrw();
  return subtract(_this__u8e3s4, multiply(divide(_this__u8e3s4, other), other));
}
function bitwiseAnd(_this__u8e3s4, other) {
  _init_properties_boxedLong_kt__v24qrw();
  return new Long(_this__u8e3s4.low_1 & other.low_1, _this__u8e3s4.high_1 & other.high_1);
}
function bitwiseOr(_this__u8e3s4, other) {
  _init_properties_boxedLong_kt__v24qrw();
  return new Long(_this__u8e3s4.low_1 | other.low_1, _this__u8e3s4.high_1 | other.high_1);
}
function bitwiseXor(_this__u8e3s4, other) {
  _init_properties_boxedLong_kt__v24qrw();
  return new Long(_this__u8e3s4.low_1 ^ other.low_1, _this__u8e3s4.high_1 ^ other.high_1);
}
function numberToLong(a) {
  _init_properties_boxedLong_kt__v24qrw();
  var tmp;
  if (a instanceof Long) {
    tmp = a;
  } else {
    tmp = fromNumber(a);
  }
  return tmp;
}
function isLongArray(a) {
  _init_properties_boxedLong_kt__v24qrw();
  return isJsArray(a) && a.$type$ === 'LongArray';
}
function longArrayClass$lambda(it) {
  _init_properties_boxedLong_kt__v24qrw();
  return !(it == null) ? isLongArray(it) : false;
}
var properties_initialized_boxedLong_kt_lfwt2;
function _init_properties_boxedLong_kt__v24qrw() {
  if (!properties_initialized_boxedLong_kt_lfwt2) {
    properties_initialized_boxedLong_kt_lfwt2 = true;
    ZERO = fromInt(0);
    ONE = fromInt(1);
    NEG_ONE = fromInt(-1);
    MAX_VALUE = new Long(-1, 2147483647);
    MIN_VALUE = new Long(0, -2147483648);
    TWO_PWR_24_ = fromInt(16777216);
    var tmp = Array;
    longArrayClass = new PrimitiveKClassImpl(tmp, 'LongArray', longArrayClass$lambda);
  }
}
function charSequenceGet(a, index) {
  var tmp;
  if (isString(a)) {
    tmp = charCodeAt(a, index);
  } else {
    tmp = a.get_kdzpvg_k$(index);
  }
  return tmp;
}
function isString(a) {
  return typeof a === 'string';
}
function charCodeAt(_this__u8e3s4, index) {
  return _this__u8e3s4.charCodeAt(index);
}
function charSequenceLength(a) {
  var tmp;
  if (isString(a)) {
    tmp = a.length;
  } else {
    tmp = a.get_length_g42xv3_k$();
  }
  return tmp;
}
function charSequenceSubSequence(a, startIndex, endIndex) {
  var tmp;
  if (isString(a)) {
    tmp = substring(a, startIndex, endIndex);
  } else {
    tmp = a.subSequence_hm5hnj_k$(startIndex, endIndex);
  }
  return tmp;
}
function arrayToString(array) {
  return joinToString(array, ', ', '[', ']', VOID, VOID, arrayToString$lambda);
}
function contentEqualsInternal(_this__u8e3s4, other) {
  var a = _this__u8e3s4;
  var b = other;
  if (a === b)
    return true;
  if (a == null || b == null || !isArrayish(b) || a.length != b.length)
    return false;
  var inductionVariable = 0;
  var last = a.length;
  if (inductionVariable < last)
    do {
      var i = inductionVariable;
      inductionVariable = inductionVariable + 1 | 0;
      if (!equals(a[i], b[i])) {
        return false;
      }
    }
     while (inductionVariable < last);
  return true;
}
function contentHashCodeInternal(_this__u8e3s4) {
  var a = _this__u8e3s4;
  if (a == null)
    return 0;
  var result = 1;
  var inductionVariable = 0;
  var last = a.length;
  if (inductionVariable < last)
    do {
      var i = inductionVariable;
      inductionVariable = inductionVariable + 1 | 0;
      result = imul_0(result, 31) + hashCode_0(a[i]) | 0;
    }
     while (inductionVariable < last);
  return result;
}
function arrayToString$lambda(it) {
  return toString_1(it);
}
function compareTo(a, b) {
  var tmp;
  switch (typeof a) {
    case 'number':
      var tmp_0;
      if (typeof b === 'number') {
        tmp_0 = doubleCompareTo(a, b);
      } else {
        if (b instanceof Long) {
          tmp_0 = doubleCompareTo(a, toNumber(b));
        } else {
          tmp_0 = primitiveCompareTo(a, b);
        }
      }

      tmp = tmp_0;
      break;
    case 'string':
    case 'boolean':
    case 'bigint':
      tmp = primitiveCompareTo(a, b);
      break;
    default:
      tmp = compareToDoNotIntrinsicify(a, b);
      break;
  }
  return tmp;
}
function doubleCompareTo(a, b) {
  var tmp;
  if (a < b) {
    tmp = -1;
  } else if (a > b) {
    tmp = 1;
  } else if (a === b) {
    var tmp_0;
    if (a !== 0) {
      tmp_0 = 0;
    } else {
      var ia = 1 / a;
      var tmp_1;
      if (ia === 1 / b) {
        tmp_1 = 0;
      } else {
        if (ia < 0) {
          tmp_1 = -1;
        } else {
          tmp_1 = 1;
        }
      }
      tmp_0 = tmp_1;
    }
    tmp = tmp_0;
  } else if (a !== a) {
    tmp = b !== b ? 0 : 1;
  } else {
    tmp = -1;
  }
  return tmp;
}
function primitiveCompareTo(a, b) {
  return a < b ? -1 : a > b ? 1 : 0;
}
function compareToDoNotIntrinsicify(a, b) {
  return a.compareTo_hpufkf_k$(b);
}
function identityHashCode(obj) {
  return getObjectHashCode(obj);
}
function defineProp(obj, name, getter, setter, enumerable) {
  return Object.defineProperty(obj, name, {configurable: true, get: getter, set: setter, enumerable: enumerable});
}
function getObjectHashCode(obj) {
  if (!('kotlinHashCodeValue$' in obj)) {
    var hash = calculateRandomHash();
    var descriptor = new Object();
    descriptor.value = hash;
    descriptor.enumerable = false;
    Object.defineProperty(obj, 'kotlinHashCodeValue$', descriptor);
  }
  return obj['kotlinHashCodeValue$'];
}
function calculateRandomHash() {
  return Math.random() * 4.294967296E9 | 0;
}
function toString_1(o) {
  var tmp;
  if (o == null) {
    tmp = 'null';
  } else if (isArrayish(o)) {
    tmp = '[...]';
  } else if (!(typeof o.toString === 'function')) {
    tmp = anyToString(o);
  } else {
    tmp = o.toString();
  }
  return tmp;
}
function anyToString(o) {
  return Object.prototype.toString.call(o);
}
function equals(obj1, obj2) {
  if (obj1 == null) {
    return obj2 == null;
  }
  if (obj2 == null) {
    return false;
  }
  if (typeof obj1 === 'object' && typeof obj1.equals === 'function') {
    return obj1.equals(obj2);
  }
  if (obj1 !== obj1) {
    return obj2 !== obj2;
  }
  if (typeof obj1 === 'number' && typeof obj2 === 'number') {
    var tmp;
    if (obj1 === obj2) {
      var tmp_0;
      if (obj1 !== 0) {
        tmp_0 = true;
      } else {
        var tmp_1 = 1 / obj1;
        tmp_0 = tmp_1 === 1 / obj2;
      }
      tmp = tmp_0;
    } else {
      tmp = false;
    }
    return tmp;
  }
  if (isCallableReference(obj1) && isCallableReference(obj2)) {
    if (obj1 === obj2)
      return true;
    if (obj1.$id != obj2.$id)
      return false;
    if (obj1.$flags != obj2.$flags)
      return false;
    if (obj1.$arity != obj2.$arity)
      return false;
    if (obj1.$bound == null && obj2.$bound == null)
      return true;
    if (obj1.$bound === obj2.$bound)
      return true;
    if (!isJsArray(obj1.$bound) || !isJsArray(obj2.$bound))
      return false;
    var bound1 = obj1.$bound;
    var bound2 = obj2.$bound;
    return contentEqualsInternal(bound1, bound2);
  }
  return obj1 === obj2;
}
function hashCode_0(obj) {
  if (obj == null)
    return 0;
  var typeOf = typeof obj;
  var tmp;
  switch (typeOf) {
    case 'object':
      tmp = 'function' === typeof obj.hashCode ? obj.hashCode() : getObjectHashCode(obj);
      break;
    case 'function':
      tmp = isCallableReference(obj) ? getCallableReferenceHashCode(obj) : getObjectHashCode(obj);
      break;
    case 'number':
      tmp = getNumberHashCode(obj);
      break;
    case 'boolean':

      tmp = getBooleanHashCode(obj);
      break;
    case 'string':
      tmp = getStringHashCode(String(obj));
      break;
    case 'bigint':

      tmp = getBigIntHashCode(obj);
      break;
    case 'symbol':
      tmp = getSymbolHashCode(obj);
      break;
    default:
      tmp = function () {
        throw new Error('Unexpected typeof `' + typeOf + '`');
      }();
      break;
  }
  return tmp;
}
function getCallableReferenceHashCode(obj) {
  var hash = obj.$flags;
  hash = imul_0(31, hash) + hashCode_0(obj.$id) | 0;
  var tmp = imul_0(31, hash);
  var tmp0_elvis_lhs = obj.$arity;
  hash = tmp + (tmp0_elvis_lhs == null ? -1 : tmp0_elvis_lhs) | 0;
  var bound = obj.$bound;
  if (bound != null && isJsArray(bound)) {
    var boundArray = bound;
    hash = imul_0(31, hash) + contentHashCodeInternal(boundArray) | 0;
  }
  return hash;
}
function getBooleanHashCode(value) {
  return value ? 1231 : 1237;
}
function getStringHashCode(str) {
  var hash = 0;
  var length = str.length;
  var inductionVariable = 0;
  var last = length - 1 | 0;
  if (inductionVariable <= last)
    do {
      var i = inductionVariable;
      inductionVariable = inductionVariable + 1 | 0;
      var code = str.charCodeAt(i);
      hash = imul_0(hash, 31) + code | 0;
    }
     while (!(i === last));
  return hash;
}
function getBigIntHashCode(value) {
  var shiftNumber = BigInt(32);
  var mask = BigInt(4.294967295E9);
  var bigNumber = abs(value);
  var hashCode = 0;
  var tmp;
  if (value < 0) {
    tmp = -1;
  } else {
    tmp = 1;
  }
  var signum = tmp;
  $l$loop: while (true) {
    if (!!(bigNumber == 0)) {
      break $l$loop;
    }
    var self_0 = bigNumber & mask;
    var chunk = Number(self_0);
    hashCode = imul_0(31, hashCode) + chunk | 0;
    bigNumber = bigNumber >> shiftNumber;
  }
  return imul_0(hashCode, signum);
}
function getSymbolHashCode(value) {
  var hashCodeMap = symbolIsSharable(value) ? getSymbolMap() : getSymbolWeakMap();
  var cachedHashCode = hashCodeMap.get(value);
  if (cachedHashCode !== VOID)
    return cachedHashCode;
  var hash = calculateRandomHash();
  hashCodeMap.set(value, hash);
  return hash;
}
function symbolIsSharable(symbol) {
  return Symbol.keyFor(symbol) != VOID;
}
function getSymbolMap() {
  if (symbolMap === VOID) {
    symbolMap = new Map();
  }
  return symbolMap;
}
function getSymbolWeakMap() {
  if (symbolWeakMap === VOID) {
    symbolWeakMap = new WeakMap();
  }
  return symbolWeakMap;
}
var symbolMap;
var symbolWeakMap;
function boxIntrinsic(x) {
  var message = 'Should be lowered';
  throw IllegalStateException.new_kotlin_IllegalStateException_w47ei6_k$(toString_1(message));
}
function unboxIntrinsic(x) {
  var message = 'Should be lowered';
  throw IllegalStateException.new_kotlin_IllegalStateException_w47ei6_k$(toString_1(message));
}
function captureStack(instance, constructorFunction) {
  if (Error.captureStackTrace != null) {
    Error.captureStackTrace(instance, constructorFunction);
  } else {
    instance.stack = (new Error()).stack;
  }
}
function protoOf(constructor) {
  return constructor.prototype;
}
function createThis(ctor, box) {
  var self_0 = Object.create(ctor.prototype);
  boxApply(self_0, box);
  return self_0;
}
function boxApply(self_0, box) {
  if (box !== VOID) {
    Object.assign(self_0, box);
  }
}
function createExternalThis(ctor, superExternalCtor, parameters, box) {
  var tmp;
  if (box === VOID) {
    tmp = ctor;
  } else {
    var newCtor = class extends ctor {}
    Object.assign(newCtor.prototype, box);
    newCtor.constructor = ctor;
    tmp = newCtor;
  }
  var selfCtor = tmp;
  return Reflect.construct(superExternalCtor, parameters, selfCtor);
}
function isUndefined(value) {
  return value === VOID;
}
function setPropertiesToThrowableInstance(this_, message, cause) {
  this_.name = Object.getPrototypeOf(this_).constructor.name;
  if (message == null) {
    var tmp;
    if (isUndefined(message)) {
      var tmp1_elvis_lhs = cause == null ? null : cause.toString();
      tmp = tmp1_elvis_lhs == null ? VOID : tmp1_elvis_lhs;
    } else {
      tmp = VOID;
    }
    this_.message = tmp;
  }
}
function noWhenBranchMatchedException() {
  throw NoWhenBranchMatchedException.new_kotlin_NoWhenBranchMatchedException_9ooqm1_k$();
}
function THROW_NPE() {
  throw NullPointerException.new_kotlin_NullPointerException_q6jd54_k$();
}
function THROW_CCE() {
  throw ClassCastException.new_kotlin_ClassCastException_zhuhe1_k$();
}
function ensureNotNull(v) {
  var tmp;
  if (v == null) {
    THROW_NPE();
  } else {
    tmp = v;
  }
  return tmp;
}
function jsGenerateInterfaceSymbol() {
  return generateInterfaceSymbolById();
}
function createMetadata(kind, name, defaultConstructor, associatedObjectKey, associatedObjects, suspendArity) {
  var undef = VOID;
  return {kind: kind, simpleName: name, associatedObjectKey: associatedObjectKey, associatedObjects: associatedObjects, suspendArity: suspendArity, $kClass$: undef, defaultConstructor: defaultConstructor};
}
function initMetadataForClass(ctor, name, defaultConstructor, parent, interfaces, suspendArity, associatedObjectKey, associatedObjects) {
  var kind = 'class';
  initMetadataFor(kind, ctor, name, defaultConstructor, parent, interfaces, suspendArity, associatedObjectKey, associatedObjects);
}
function initMetadataFor(kind, ctor, name, defaultConstructor, parent, interfaces, suspendArity, associatedObjectKey, associatedObjects) {
  if (!(parent == null)) {
    ctor.prototype = Object.create(parent.prototype);
    ctor.prototype.constructor = ctor;
  }
  var metadata = createMetadata(kind, name, defaultConstructor, associatedObjectKey, associatedObjects, suspendArity);
  ctor.$metadata$ = metadata;
  var prototype = ctor.prototype;
  if (!(interfaces == null)) {
    var inductionVariable = 0;
    var last = interfaces.length;
    while (inductionVariable < last) {
      var i = interfaces[inductionVariable];
      inductionVariable = inductionVariable + 1 | 0;
      Object.assign(prototype, i.prototype);
      prototype[i.Symbol] = true;
    }
  }
  if (kind === 'interface') {
    ctor.Symbol = Symbol();
  }
}
function generateInterfaceSymbolById() {
  return '#__interface_' + generateInterfaceId();
}
function generateInterfaceId() {
  if (globalInterfaceId === VOID) {
    globalInterfaceId = 0;
  }
  globalInterfaceId = globalInterfaceId + 1 | 0;
  return globalInterfaceId;
}
var globalInterfaceId;
function initMetadataForObject(ctor, name, defaultConstructor, parent, interfaces, suspendArity, associatedObjectKey, associatedObjects) {
  var kind = 'object';
  initMetadataFor(kind, ctor, name, defaultConstructor, parent, interfaces, suspendArity, associatedObjectKey, associatedObjects);
}
function initMetadataForInterface(ctor, name, defaultConstructor, parent, interfaces, suspendArity, associatedObjectKey, associatedObjects) {
  var kind = 'interface';
  initMetadataFor(kind, ctor, name, defaultConstructor, parent, interfaces, suspendArity, associatedObjectKey, associatedObjects);
}
function initMetadataForLambda(ctor, parent, interfaces, suspendArity) {
  initMetadataForClass(ctor, 'Lambda', VOID, parent, interfaces, suspendArity, VOID, VOID);
}
function initMetadataForCoroutine(ctor, parent, interfaces, suspendArity) {
  initMetadataForClass(ctor, 'Coroutine', VOID, parent, interfaces, suspendArity, VOID, VOID);
}
function initMetadataForFunctionReference(ctor, parent, interfaces, suspendArity) {
  initMetadataForClass(ctor, 'FunctionReference', VOID, parent, interfaces, suspendArity, VOID, VOID);
}
function initMetadataForCompanion(ctor, parent, interfaces, suspendArity) {
  initMetadataForObject(ctor, 'Companion', VOID, parent, interfaces, suspendArity, VOID, VOID);
}
function toByte(a) {
  return a << 24 >> 24;
}
function numberToInt(a) {
  var tmp;
  if (a instanceof Long) {
    tmp = convertToInt(a);
  } else {
    tmp = doubleToInt(a);
  }
  return tmp;
}
function doubleToInt(a) {
  var tmp;
  if (a > 2147483647) {
    tmp = 2147483647;
  } else if (a < -2147483648) {
    tmp = -2147483648;
  } else {
    tmp = a | 0;
  }
  return tmp;
}
function toShort(a) {
  return a << 16 >> 16;
}
function numberToChar(a) {
  var this_0 = numberToInt(a);
  var tmp$ret$0 = _UShort___init__impl__jigrne(toShort(this_0));
  return _Char___init__impl__6a9atx_0(tmp$ret$0);
}
var StringCompanionObject_instance;
function StringCompanionObject_getInstance() {
  return StringCompanionObject_instance;
}
function numberRangeToNumber(start, endInclusive) {
  return new IntRange(start, endInclusive);
}
function get_propertyRefClassMetadataCache() {
  _init_properties_reflectRuntime_kt__5r4uu3();
  return propertyRefClassMetadataCache;
}
var propertyRefClassMetadataCache;
function metadataObject() {
  _init_properties_reflectRuntime_kt__5r4uu3();
  return createMetadata('class', VOID, VOID, VOID, VOID, VOID);
}
function getPropertyCallableRef(name, paramCount, superType, getter, setter, linkageError) {
  _init_properties_reflectRuntime_kt__5r4uu3();
  getter.get = getter;
  getter.set = setter;
  getter.callableName = name;
  return getPropertyRefClass(getter, getKPropMetadata(paramCount, setter), superType);
}
function getPropertyRefClass(obj, metadata, superType) {
  _init_properties_reflectRuntime_kt__5r4uu3();
  obj.$metadata$ = metadata;
  obj.constructor = obj;
  var symbol = superType.Symbol;
  if (symbol != null) {
    obj[symbol] = true;
  }
  Object.assign(obj, superType.prototype);
  return obj;
}
function getKPropMetadata(paramCount, setter) {
  _init_properties_reflectRuntime_kt__5r4uu3();
  return get_propertyRefClassMetadataCache()[paramCount][setter == null ? 0 : 1];
}
function constructCallableReference(callable, arity, flags, signatureId, name, bounds) {
  _init_properties_reflectRuntime_kt__5r4uu3();
  callable.callableName = name;
  callable.$flags = flags;
  callable.$arity = arity;
  callable.$id = signatureId;
  callable.$bound = bounds;
  return callable;
}
var properties_initialized_reflectRuntime_kt_inkhwd;
function _init_properties_reflectRuntime_kt__5r4uu3() {
  if (!properties_initialized_reflectRuntime_kt_inkhwd) {
    properties_initialized_reflectRuntime_kt_inkhwd = true;
    var tmp = [metadataObject(), metadataObject()];
    var tmp_0 = [metadataObject(), metadataObject()];
    propertyRefClassMetadataCache = [tmp, tmp_0, [metadataObject(), metadataObject()]];
  }
}
function isArrayish(o) {
  return isJsArray(o) || isView(o);
}
function isJsArray(obj) {
  return Array.isArray(obj);
}
function isCallableReference(value) {
  return typeof value === 'function' && value.$flags != null && value.$arity != null;
}
function isInterface(obj, iface) {
  return obj[iface.Symbol] === true;
}
function isArray(obj) {
  var tmp;
  if (isJsArray(obj)) {
    tmp = !obj.$type$;
  } else {
    tmp = false;
  }
  return tmp;
}
function isNumber(a) {
  var tmp;
  if (typeof a === 'number') {
    tmp = true;
  } else {
    tmp = a instanceof Long;
  }
  return tmp;
}
function isComparable(value) {
  var type = typeof value;
  return type === 'string' || type === 'boolean' || isNumber(value) || isInterface(value, Comparable);
}
function isCharSequence(value) {
  return typeof value === 'string' || isInterface(value, CharSequence);
}
function isBooleanArray(a) {
  return isJsArray(a) && a.$type$ === 'BooleanArray';
}
function isByteArray(a) {
  return a instanceof Int8Array;
}
function isShortArray(a) {
  return a instanceof Int16Array;
}
function isCharArray(a) {
  var tmp;
  if (a instanceof Uint16Array) {
    tmp = a.$type$ === 'CharArray';
  } else {
    tmp = false;
  }
  return tmp;
}
function isIntArray(a) {
  return a instanceof Int32Array;
}
function isFloatArray(a) {
  return a instanceof Float32Array;
}
function isDoubleArray(a) {
  return a instanceof Float64Array;
}
function get_VOID() {
  _init_properties_void_kt__3zg9as();
  return VOID;
}
var VOID;
var properties_initialized_void_kt_e4ret2;
function _init_properties_void_kt__3zg9as() {
  if (!properties_initialized_void_kt_e4ret2) {
    properties_initialized_void_kt_e4ret2 = true;
    VOID = void 0;
  }
}
function copyOf(_this__u8e3s4, newSize) {
  if (!(newSize >= 0)) {
    var message = 'Invalid new array size: ' + newSize + '.';
    throw IllegalArgumentException.new_kotlin_IllegalArgumentException_sfqr8_k$(toString_1(message));
  }
  var size = _this__u8e3s4.length;
  var tmp;
  if (newSize < 16 || size < 16) {
    tmp = fillFrom(_this__u8e3s4, new Int32Array(newSize));
  } else if (newSize > size) {
    var this_0 = new Int32Array(newSize);
    this_0.set(_this__u8e3s4);
    tmp = this_0;
  } else {
    tmp = _this__u8e3s4.slice(0, newSize);
  }
  return tmp;
}
function copyOf_0(_this__u8e3s4, newSize) {
  if (!(newSize >= 0)) {
    var message = 'Invalid new array size: ' + newSize + '.';
    throw IllegalArgumentException.new_kotlin_IllegalArgumentException_sfqr8_k$(toString_1(message));
  }
  return arrayCopyResize(_this__u8e3s4, newSize, null);
}
function contentEquals(_this__u8e3s4, other) {
  return contentEqualsInternal(_this__u8e3s4, other);
}
function contentHashCode(_this__u8e3s4) {
  return contentHashCodeInternal(_this__u8e3s4);
}
function asList(_this__u8e3s4) {
  return ArrayList.new_kotlin_collections_ArrayList_qfbsh5_k$(_this__u8e3s4);
}
function sortWith(_this__u8e3s4, comparator) {
  if (_this__u8e3s4.length > 1) {
    sortArrayWith(_this__u8e3s4, comparator);
  }
}
function getCategoryValue(c) {
  return (getCategoryValue.all ??= 'Cn Lu Ll Lt Lm Lo Mn Me Mc Nd Nl No Zs Zl Zp Cc Cf Cn Co Cs Pd Ps Pe Pc Po Sm Sc Sk So Pi Pf'.split(' ').map(name => new RegExp('\\p{' + name + '}', 'u'))).findIndex(members => members.test(String.fromCharCode(c)));
}
function reverse(_this__u8e3s4) {
  var midPoint = (_this__u8e3s4.get_size_woubt6_k$() / 2 | 0) - 1 | 0;
  if (midPoint < 0)
    return Unit_instance;
  var reverseIndex = get_lastIndex_0(_this__u8e3s4);
  var inductionVariable = 0;
  if (inductionVariable <= midPoint)
    do {
      var index = inductionVariable;
      inductionVariable = inductionVariable + 1 | 0;
      var tmp = _this__u8e3s4.get_c1px32_k$(index);
      _this__u8e3s4.set_82063s_k$(index, _this__u8e3s4.get_c1px32_k$(reverseIndex));
      _this__u8e3s4.set_82063s_k$(reverseIndex, tmp);
      reverseIndex = reverseIndex - 1 | 0;
    }
     while (!(index === midPoint));
}
function isDigitImpl(_this__u8e3s4) {
  return digitToIntImpl(_this__u8e3s4) >= 0;
}
function digitToIntImpl(c) {
  return String.fromCharCode(c - 9, c - 8, c - 7, c - 6, c - 5, c - 4, c - 3, c - 2, c - 1, c).match(/\p{Nd}*$/u)[0].length - 1;
}
function isLetterImpl(c) {
  return /\p{L}/u.test(String.fromCharCode(c));
}
function isWhitespaceImpl(c) {
  return /[\t-\r\x1c-\x1f\p{Z}]/u.test(String.fromCharCode(c));
}
function isNaN_0(_this__u8e3s4) {
  return !(_this__u8e3s4 === _this__u8e3s4);
}
function takeHighestOneBit(_this__u8e3s4) {
  var tmp;
  if (_this__u8e3s4 === 0) {
    tmp = 0;
  } else {
    tmp = 1 << (31 - clz32(_this__u8e3s4) | 0);
  }
  return tmp;
}
function isFinite(_this__u8e3s4) {
  return !isInfinite_0(_this__u8e3s4) && !isNaN_1(_this__u8e3s4);
}
function isFinite_0(_this__u8e3s4) {
  return !isInfinite(_this__u8e3s4) && !isNaN_0(_this__u8e3s4);
}
function isInfinite(_this__u8e3s4) {
  return _this__u8e3s4 === Infinity || _this__u8e3s4 === -Infinity;
}
function isInfinite_0(_this__u8e3s4) {
  return _this__u8e3s4 === Infinity || _this__u8e3s4 === -Infinity;
}
function isNaN_1(_this__u8e3s4) {
  return !(_this__u8e3s4 === _this__u8e3s4);
}
var Unit_instance;
function Unit_getInstance() {
  return Unit_instance;
}
function uintCompare(v1, v2) {
  var tmp;
  if (v1 === v2) {
    tmp = 0;
  } else {
    var tmp_0 = v1 >>> 0;
    if (tmp_0 < v2 >>> 0) {
      tmp = -1;
    } else {
      tmp = 1;
    }
  }
  return tmp;
}
function uintDivide(v1, v2) {
  var tmp = _UInt___get_data__impl__f0vqqw(v1) >>> 0;
  var this_0 = tmp / (_UInt___get_data__impl__f0vqqw(v2) >>> 0) | 0;
  return _UInt___init__impl__l7qpdl(this_0);
}
function copyToArray(collection) {
  var tmp;
  if (collection.toArray !== undefined) {
    tmp = collection.toArray();
  } else {
    tmp = collectionToArray(collection);
  }
  return tmp;
}
function checkIndexOverflow(index) {
  if (index < 0) {
    throwIndexOverflow();
  }
  return index;
}
function collectionToArray(collection) {
  return collectionToArrayCommonImpl(collection);
}
function listOf(element) {
  var tmp$ret$0 = [element];
  return ArrayList.new_kotlin_collections_ArrayList_qfbsh5_k$(tmp$ret$0);
}
function mapCapacity(expectedSize) {
  return expectedSize;
}
function mapOf(pair) {
  return hashMapOf([pair]);
}
function setOf(element) {
  return hashSetOf([element]);
}
function checkCountOverflow(count) {
  if (count < 0) {
    throwCountOverflow();
  }
  return count;
}
function sortWith_0(_this__u8e3s4, comparator) {
  collectionsSort(_this__u8e3s4, comparator);
}
function collectionsSort(list, comparator) {
  if (list.get_size_woubt6_k$() <= 1)
    return Unit_instance;
  var array = copyToArray(list);
  sortArrayWith(array, comparator);
  var inductionVariable = 0;
  var last = array.length;
  if (inductionVariable < last)
    do {
      var i = inductionVariable;
      inductionVariable = inductionVariable + 1 | 0;
      list.set_82063s_k$(i, array[i]);
    }
     while (inductionVariable < last);
}
function AbstractMutableCollection$retainAll$lambda($elements) {
  return (it) => !$elements.contains_aljjnj_k$(it);
}
function arrayOfUninitializedElements(capacity) {
  if (!(capacity >= 0)) {
    var message = 'capacity must be non-negative.';
    throw IllegalArgumentException.new_kotlin_IllegalArgumentException_sfqr8_k$(toString_1(message));
  }
  return Array(capacity);
}
function resetRange(_this__u8e3s4, fromIndex, toIndex) {
  _this__u8e3s4.fill(null, fromIndex, toIndex);
}
function copyOfUninitializedElements(_this__u8e3s4, newSize) {
  return copyOf_0(_this__u8e3s4, newSize);
}
function resetAt(_this__u8e3s4, index) {
  _this__u8e3s4[index] = null;
}
var Companion_instance_2;
function Companion_getInstance_2() {
  if (Companion_instance_2 === VOID)
    new Companion_2();
  return Companion_instance_2;
}
function increaseLength($this, amount) {
  var previous = $this.get_size_woubt6_k$();
  $this.array_1.length = $this.get_size_woubt6_k$() + amount | 0;
  return previous;
}
function rangeCheck($this, index) {
  Companion_instance_6.checkElementIndex_s0yg86_k$(index, $this.get_size_woubt6_k$());
  return index;
}
function insertionRangeCheck($this, index) {
  Companion_instance_6.checkPositionIndex_w4k0on_k$(index, $this.get_size_woubt6_k$());
  return index;
}
var _stableSortingIsSupported;
function sortArrayWith(array, comparator) {
  if (getStableSortingIsSupported()) {
    var comparison = sortArrayWith$lambda(comparator);
    array.sort(comparison);
  } else {
    mergeSort(array, 0, get_lastIndex(array), comparator);
  }
}
function getStableSortingIsSupported() {
  var tmp0_safe_receiver = _stableSortingIsSupported;
  if (tmp0_safe_receiver == null)
    null;
  else {
    return tmp0_safe_receiver;
  }
  _stableSortingIsSupported = false;
  var array = [];
  var inductionVariable = 0;
  if (inductionVariable < 600)
    do {
      var index = inductionVariable;
      inductionVariable = inductionVariable + 1 | 0;
      array.push(index);
    }
     while (inductionVariable < 600);
  var comparison = getStableSortingIsSupported$lambda;
  array.sort(comparison);
  var inductionVariable_0 = 1;
  var last = array.length;
  if (inductionVariable_0 < last)
    do {
      var index_0 = inductionVariable_0;
      inductionVariable_0 = inductionVariable_0 + 1 | 0;
      var a = array[index_0 - 1 | 0];
      var b = array[index_0];
      if ((a & 3) === (b & 3) && a >= b)
        return false;
    }
     while (inductionVariable_0 < last);
  _stableSortingIsSupported = true;
  return true;
}
function mergeSort(array, start, endInclusive, comparator) {
  var size = array.length;
  var buffer = Array(size);
  var result = mergeSort_0(array, buffer, start, endInclusive, comparator);
  if (!(result === array)) {
    var inductionVariable = start;
    if (inductionVariable <= endInclusive)
      do {
        var i = inductionVariable;
        inductionVariable = inductionVariable + 1 | 0;
        array[i] = result[i];
      }
       while (!(i === endInclusive));
  }
}
function mergeSort_0(array, buffer, start, end, comparator) {
  if (start === end) {
    return array;
  }
  var median = (start + end | 0) / 2 | 0;
  var left = mergeSort_0(array, buffer, start, median, comparator);
  var right = mergeSort_0(array, buffer, median + 1 | 0, end, comparator);
  var target = left === buffer ? array : buffer;
  var leftIndex = start;
  var rightIndex = median + 1 | 0;
  var inductionVariable = start;
  if (inductionVariable <= end)
    do {
      var i = inductionVariable;
      inductionVariable = inductionVariable + 1 | 0;
      if (leftIndex <= median && rightIndex <= end) {
        var leftValue = left[leftIndex];
        var rightValue = right[rightIndex];
        if (comparator.compare(leftValue, rightValue) <= 0) {
          target[i] = leftValue;
          leftIndex = leftIndex + 1 | 0;
        } else {
          target[i] = rightValue;
          rightIndex = rightIndex + 1 | 0;
        }
      } else if (leftIndex <= median) {
        target[i] = left[leftIndex];
        leftIndex = leftIndex + 1 | 0;
      } else {
        target[i] = right[rightIndex];
        rightIndex = rightIndex + 1 | 0;
      }
    }
     while (!(i === end));
  return target;
}
function sortArrayWith$lambda($comparator) {
  return (a, b) => $comparator.compare(a, b);
}
function getStableSortingIsSupported$lambda(a, b) {
  return (a & 3) - (b & 3) | 0;
}
function init_kotlin_collections_HashMap(_this__u8e3s4) {
  _this__u8e3s4.entriesView_1 = null;
}
function init_kotlin_collections_HashSet(_this__u8e3s4) {
}
function computeHashSize($this, capacity) {
  return takeHighestOneBit(imul_0(coerceAtLeast(capacity, 1), 3));
}
function computeShift($this, hashSize) {
  return clz32(hashSize) + 1 | 0;
}
function checkForComodification($this) {
  if (!($this.map_1.modCount_1 === $this.expectedModCount_1))
    throw ConcurrentModificationException.new_kotlin_ConcurrentModificationException_snpq2y_k$('The backing map has been modified after this entry was obtained.');
}
function _get_capacity__a9k9f3($this) {
  return $this.keysArray_1.length;
}
function _get_hashSize__tftcho($this) {
  return $this.hashArray_1.length;
}
function registerModification($this) {
  $this.modCount_1 = $this.modCount_1 + 1 | 0;
}
function ensureExtraCapacity($this, n) {
  if (shouldCompact($this, n)) {
    compact($this, true);
  } else {
    ensureCapacity($this, $this.length_1 + n | 0);
  }
}
function shouldCompact($this, extraCapacity) {
  var spareCapacity = _get_capacity__a9k9f3($this) - $this.length_1 | 0;
  var gaps = $this.length_1 - $this.get_size_woubt6_k$() | 0;
  return spareCapacity < extraCapacity && (gaps + spareCapacity | 0) >= extraCapacity && gaps >= (_get_capacity__a9k9f3($this) / 4 | 0);
}
function ensureCapacity($this, minCapacity) {
  if (minCapacity < 0)
    throw RuntimeException.new_kotlin_RuntimeException_xu1s8h_k$('too many elements');
  if (minCapacity > _get_capacity__a9k9f3($this)) {
    var newSize = Companion_instance_6.newCapacity_k5ozfy_k$(_get_capacity__a9k9f3($this), minCapacity);
    $this.keysArray_1 = copyOfUninitializedElements($this.keysArray_1, newSize);
    var tmp = $this;
    var tmp0_safe_receiver = $this.valuesArray_1;
    tmp.valuesArray_1 = tmp0_safe_receiver == null ? null : copyOfUninitializedElements(tmp0_safe_receiver, newSize);
    $this.presenceArray_1 = copyOf($this.presenceArray_1, newSize);
    var newHashSize = computeHashSize(Companion_instance_3, newSize);
    if (newHashSize > _get_hashSize__tftcho($this)) {
      rehash($this, newHashSize);
    }
  }
}
function allocateValuesArray($this) {
  var curValuesArray = $this.valuesArray_1;
  if (!(curValuesArray == null))
    return curValuesArray;
  var newValuesArray = arrayOfUninitializedElements(_get_capacity__a9k9f3($this));
  $this.valuesArray_1 = newValuesArray;
  return newValuesArray;
}
function hash($this, key) {
  return key == null ? 0 : imul_0(hashCode_0(key), -1640531527) >>> $this.hashShift_1 | 0;
}
function compact($this, updateHashArray) {
  var i = 0;
  var j = 0;
  var valuesArray = $this.valuesArray_1;
  while (i < $this.length_1) {
    var hash = $this.presenceArray_1[i];
    if (hash >= 0) {
      $this.keysArray_1[j] = $this.keysArray_1[i];
      if (!(valuesArray == null)) {
        valuesArray[j] = valuesArray[i];
      }
      if (updateHashArray) {
        $this.presenceArray_1[j] = hash;
        $this.hashArray_1[hash] = j + 1 | 0;
      }
      j = j + 1 | 0;
    }
    i = i + 1 | 0;
  }
  resetRange($this.keysArray_1, j, $this.length_1);
  if (valuesArray == null)
    null;
  else {
    resetRange(valuesArray, j, $this.length_1);
  }
  $this.length_1 = j;
}
function rehash($this, newHashSize) {
  registerModification($this);
  if ($this.length_1 > $this._size_1) {
    compact($this, false);
  }
  $this.hashArray_1 = new Int32Array(newHashSize);
  $this.hashShift_1 = computeShift(Companion_instance_3, newHashSize);
  var i = 0;
  while (i < $this.length_1) {
    var _unary__edvuaz = i;
    i = _unary__edvuaz + 1 | 0;
    if (!putRehash($this, _unary__edvuaz)) {
      throw IllegalStateException.new_kotlin_IllegalStateException_w47ei6_k$('This cannot happen with fixed magic multiplier and grow-only hash array. Have object hashCodes changed?');
    }
  }
}
function putRehash($this, i) {
  var hash_0 = hash($this, $this.keysArray_1[i]);
  var probesLeft = $this.maxProbeDistance_1;
  while (true) {
    var index = $this.hashArray_1[hash_0];
    if (index === 0) {
      $this.hashArray_1[hash_0] = i + 1 | 0;
      $this.presenceArray_1[i] = hash_0;
      return true;
    }
    probesLeft = probesLeft - 1 | 0;
    if (probesLeft < 0)
      return false;
    var _unary__edvuaz = hash_0;
    hash_0 = _unary__edvuaz - 1 | 0;
    if (_unary__edvuaz === 0)
      hash_0 = _get_hashSize__tftcho($this) - 1 | 0;
  }
}
function findKey($this, key) {
  var hash_0 = hash($this, key);
  var probesLeft = $this.maxProbeDistance_1;
  while (true) {
    var index = $this.hashArray_1[hash_0];
    if (index === 0)
      return -1;
    if (equals($this.keysArray_1[index - 1 | 0], key))
      return index - 1 | 0;
    probesLeft = probesLeft - 1 | 0;
    if (probesLeft < 0)
      return -1;
    var _unary__edvuaz = hash_0;
    hash_0 = _unary__edvuaz - 1 | 0;
    if (_unary__edvuaz === 0)
      hash_0 = _get_hashSize__tftcho($this) - 1 | 0;
  }
}
function findValue($this, value) {
  var i = $this.length_1;
  $l$loop: while (true) {
    i = i - 1 | 0;
    if (!(i >= 0)) {
      break $l$loop;
    }
    if ($this.presenceArray_1[i] >= 0 && equals(ensureNotNull($this.valuesArray_1)[i], value))
      return i;
  }
  return -1;
}
function addKey($this, key) {
  $this.checkIsMutable_h5js84_k$();
  retry: while (true) {
    var hash_0 = hash($this, key);
    var tentativeMaxProbeDistance = coerceAtMost(imul_0($this.maxProbeDistance_1, 2), _get_hashSize__tftcho($this) / 2 | 0);
    var probeDistance = 0;
    while (true) {
      var index = $this.hashArray_1[hash_0];
      if (index === 0) {
        if ($this.length_1 >= _get_capacity__a9k9f3($this)) {
          ensureExtraCapacity($this, 1);
          continue retry;
        }
        var _unary__edvuaz = $this.length_1;
        $this.length_1 = _unary__edvuaz + 1 | 0;
        var putIndex = _unary__edvuaz;
        $this.keysArray_1[putIndex] = key;
        $this.presenceArray_1[putIndex] = hash_0;
        $this.hashArray_1[hash_0] = putIndex + 1 | 0;
        $this._size_1 = $this._size_1 + 1 | 0;
        registerModification($this);
        if (probeDistance > $this.maxProbeDistance_1)
          $this.maxProbeDistance_1 = probeDistance;
        return putIndex;
      }
      if (equals($this.keysArray_1[index - 1 | 0], key)) {
        return -index | 0;
      }
      probeDistance = probeDistance + 1 | 0;
      if (probeDistance > tentativeMaxProbeDistance) {
        rehash($this, imul_0(_get_hashSize__tftcho($this), 2));
        continue retry;
      }
      var _unary__edvuaz_0 = hash_0;
      hash_0 = _unary__edvuaz_0 - 1 | 0;
      if (_unary__edvuaz_0 === 0)
        hash_0 = _get_hashSize__tftcho($this) - 1 | 0;
    }
  }
}
function removeEntryAt($this, index) {
  resetAt($this.keysArray_1, index);
  var tmp0_safe_receiver = $this.valuesArray_1;
  if (tmp0_safe_receiver == null)
    null;
  else {
    resetAt(tmp0_safe_receiver, index);
  }
  removeHashAt($this, $this.presenceArray_1[index]);
  $this.presenceArray_1[index] = -1;
  $this._size_1 = $this._size_1 - 1 | 0;
  registerModification($this);
}
function removeHashAt($this, removedHash) {
  var hash_0 = removedHash;
  var hole = removedHash;
  var probeDistance = 0;
  while (true) {
    var _unary__edvuaz = hash_0;
    hash_0 = _unary__edvuaz - 1 | 0;
    if (_unary__edvuaz === 0)
      hash_0 = _get_hashSize__tftcho($this) - 1 | 0;
    var index = $this.hashArray_1[hash_0];
    probeDistance = probeDistance + 1 | 0;
    if (probeDistance > $this.maxProbeDistance_1) {
      $this.hashArray_1[hole] = 0;
      return Unit_instance;
    }
    if (index === 0) {
      $this.hashArray_1[hole] = 0;
      return Unit_instance;
    }
    var otherHash = hash($this, $this.keysArray_1[index - 1 | 0]);
    if (((otherHash - hash_0 | 0) & (_get_hashSize__tftcho($this) - 1 | 0)) >= probeDistance) {
      $this.hashArray_1[hole] = index;
      $this.presenceArray_1[index - 1 | 0] = hole;
      hole = hash_0;
      probeDistance = 0;
    }
  }
}
function contentEquals_0($this, other) {
  return $this._size_1 === other.get_size_woubt6_k$() && $this.containsAllEntries_m9iqdx_k$(other.get_entries_p20ztl_k$());
}
function putEntry($this, entry) {
  var index = addKey($this, entry.get_key_18j28a_k$());
  var valuesArray = allocateValuesArray($this);
  if (index >= 0) {
    valuesArray[index] = entry.get_value_j01efc_k$();
    return true;
  }
  var oldValue = valuesArray[(-index | 0) - 1 | 0];
  if (!equals(entry.get_value_j01efc_k$(), oldValue)) {
    valuesArray[(-index | 0) - 1 | 0] = entry.get_value_j01efc_k$();
    return true;
  }
  return false;
}
function putAllEntries($this, from) {
  if (from.isEmpty_y1axqb_k$())
    return false;
  ensureExtraCapacity($this, from.get_size_woubt6_k$());
  var it = from.iterator_jk1svi_k$();
  var updated = false;
  while (it.hasNext_bitz1p_k$()) {
    if (putEntry($this, it.next_20eer_k$()))
      updated = true;
  }
  return updated;
}
var Companion_instance_3;
function Companion_getInstance_3() {
  return Companion_instance_3;
}
function init_kotlin_collections_LinkedHashMap(_this__u8e3s4) {
}
function init_kotlin_collections_LinkedHashSet(_this__u8e3s4) {
}
function init_kotlin_UnsupportedOperationException(_this__u8e3s4) {
  captureStack(_this__u8e3s4, _this__u8e3s4.$throwableCtor_3);
}
function init_kotlin_IllegalArgumentException(_this__u8e3s4) {
  captureStack(_this__u8e3s4, _this__u8e3s4.$throwableCtor_3);
}
function init_kotlin_RuntimeException(_this__u8e3s4) {
  captureStack(_this__u8e3s4, _this__u8e3s4.$throwableCtor_2);
}
function init_kotlin_Exception(_this__u8e3s4) {
  captureStack(_this__u8e3s4, _this__u8e3s4.$throwableCtor_1);
}
function init_kotlin_NoSuchElementException(_this__u8e3s4) {
  captureStack(_this__u8e3s4, _this__u8e3s4.$throwableCtor_3);
}
function init_kotlin_IndexOutOfBoundsException(_this__u8e3s4) {
  captureStack(_this__u8e3s4, _this__u8e3s4.$throwableCtor_3);
}
function init_kotlin_IllegalStateException(_this__u8e3s4) {
  captureStack(_this__u8e3s4, _this__u8e3s4.$throwableCtor_3);
}
function init_kotlin_ConcurrentModificationException(_this__u8e3s4) {
  captureStack(_this__u8e3s4, _this__u8e3s4.$throwableCtor_3);
}
function init_kotlin_ArithmeticException(_this__u8e3s4) {
  captureStack(_this__u8e3s4, _this__u8e3s4.$throwableCtor_3);
}
function init_kotlin_NoWhenBranchMatchedException(_this__u8e3s4) {
  captureStack(_this__u8e3s4, _this__u8e3s4.$throwableCtor_3);
}
function init_kotlin_NullPointerException(_this__u8e3s4) {
  captureStack(_this__u8e3s4, _this__u8e3s4.$throwableCtor_3);
}
function init_kotlin_ClassCastException(_this__u8e3s4) {
  captureStack(_this__u8e3s4, _this__u8e3s4.$throwableCtor_3);
}
function json(pairs) {
  var res = {};
  var inductionVariable = 0;
  var last = pairs.length;
  while (inductionVariable < last) {
    var _destruct__k2r9zo = pairs[inductionVariable];
    inductionVariable = inductionVariable + 1 | 0;
    var name = _destruct__k2r9zo.component1_7eebsc_k$();
    var value = _destruct__k2r9zo.component2_7eebsb_k$();
    res[name] = value;
  }
  return res;
}
function fillFrom(src, dst) {
  var srcLen = src.length;
  var dstLen = dst.length;
  var index = 0;
  var arr = dst;
  while (index < srcLen && index < dstLen) {
    var tmp = index;
    var _unary__edvuaz = index;
    index = _unary__edvuaz + 1 | 0;
    arr[tmp] = src[_unary__edvuaz];
  }
  return dst;
}
function arrayCopyResize(source, newSize, defaultValue) {
  var result = source.slice(0, newSize);
  if (source.$type$ !== undefined) {
    result.$type$ = source.$type$;
  }
  var index = source.length;
  if (newSize > index) {
    result.length = newSize;
    while (index < newSize) {
      var _unary__edvuaz = index;
      index = _unary__edvuaz + 1 | 0;
      result[_unary__edvuaz] = defaultValue;
    }
  }
  return result;
}
function lazy(mode, initializer) {
  return new UnsafeLazyImpl(initializer);
}
function abs_0(n) {
  return compare(n, new Long(0, 0)) < 0 ? negate(n) : n;
}
function roundToInt(_this__u8e3s4) {
  var tmp;
  if (isNaN_0(_this__u8e3s4)) {
    throw IllegalArgumentException.new_kotlin_IllegalArgumentException_sfqr8_k$('Cannot round NaN value.');
  } else if (_this__u8e3s4 > 2147483647) {
    tmp = 2147483647;
  } else if (_this__u8e3s4 < -2147483648) {
    tmp = -2147483648;
  } else {
    tmp = numberToInt(Math.round(_this__u8e3s4));
  }
  return tmp;
}
function abs_1(n) {
  return n < 0 ? -n | 0 : n;
}
var NothingKClassImpl_instance;
function NothingKClassImpl_getInstance() {
  if (NothingKClassImpl_instance === VOID)
    new NothingKClassImpl();
  return NothingKClassImpl_instance;
}
function get_functionClasses() {
  _init_properties_primitives_kt__3fums4();
  return functionClasses;
}
var functionClasses;
function PrimitiveClasses$anyClass$lambda(it) {
  return !(it == null);
}
function PrimitiveClasses$numberClass$lambda(it) {
  return isNumber(it);
}
function PrimitiveClasses$booleanClass$lambda(it) {
  return !(it == null) ? typeof it === 'boolean' : false;
}
function PrimitiveClasses$byteClass$lambda(it) {
  return !(it == null) ? typeof it === 'number' : false;
}
function PrimitiveClasses$shortClass$lambda(it) {
  return !(it == null) ? typeof it === 'number' : false;
}
function PrimitiveClasses$intClass$lambda(it) {
  return !(it == null) ? typeof it === 'number' : false;
}
function PrimitiveClasses$longClass$lambda(it) {
  return it instanceof Long;
}
function PrimitiveClasses$floatClass$lambda(it) {
  return !(it == null) ? typeof it === 'number' : false;
}
function PrimitiveClasses$doubleClass$lambda(it) {
  return !(it == null) ? typeof it === 'number' : false;
}
function PrimitiveClasses$arrayClass$lambda(it) {
  return !(it == null) ? isArray(it) : false;
}
function PrimitiveClasses$stringClass$lambda(it) {
  return !(it == null) ? typeof it === 'string' : false;
}
function PrimitiveClasses$throwableClass$lambda(it) {
  return it instanceof Error;
}
function PrimitiveClasses$booleanArrayClass$lambda(it) {
  return !(it == null) ? isBooleanArray(it) : false;
}
function PrimitiveClasses$charArrayClass$lambda(it) {
  return !(it == null) ? isCharArray(it) : false;
}
function PrimitiveClasses$byteArrayClass$lambda(it) {
  return !(it == null) ? isByteArray(it) : false;
}
function PrimitiveClasses$shortArrayClass$lambda(it) {
  return !(it == null) ? isShortArray(it) : false;
}
function PrimitiveClasses$intArrayClass$lambda(it) {
  return !(it == null) ? isIntArray(it) : false;
}
function PrimitiveClasses$bigintClass$lambda(it) {
  return typeof it === 'bigint';
}
function PrimitiveClasses$longArrayClass$lambda(it) {
  return !(it == null) ? isLongArray(it) : false;
}
function PrimitiveClasses$floatArrayClass$lambda(it) {
  return !(it == null) ? isFloatArray(it) : false;
}
function PrimitiveClasses$doubleArrayClass$lambda(it) {
  return !(it == null) ? isDoubleArray(it) : false;
}
function PrimitiveClasses$functionClass$lambda($arity) {
  return (it) => {
    var tmp;
    if (typeof it === 'function') {
      tmp = it.length === $arity;
    } else {
      tmp = false;
    }
    return tmp;
  };
}
var PrimitiveClasses_instance;
function PrimitiveClasses_getInstance() {
  if (PrimitiveClasses_instance === VOID)
    new PrimitiveClasses();
  return PrimitiveClasses_instance;
}
var properties_initialized_primitives_kt_jle18u;
function _init_properties_primitives_kt__3fums4() {
  if (!properties_initialized_primitives_kt_jle18u) {
    properties_initialized_primitives_kt_jle18u = true;
    functionClasses = Array(0);
  }
}
function getKClass(jClass) {
  if (jClass === String) {
    return PrimitiveClasses_getInstance().stringClass;
  }
  var metadata = jClass.$metadata$;
  var tmp;
  if (metadata != null) {
    var tmp_0;
    if (metadata.$kClass$ == null) {
      var kClass = new SimpleKClassImpl(jClass);
      metadata.$kClass$ = kClass;
      tmp_0 = kClass;
    } else {
      tmp_0 = metadata.$kClass$;
    }
    tmp = tmp_0;
  } else {
    tmp = new SimpleKClassImpl(jClass);
  }
  return tmp;
}
function getKClassFromExpression(e) {
  var tmp;
  switch (typeof e) {
    case 'string':
      tmp = PrimitiveClasses_getInstance().stringClass;
      break;
    case 'number':
      var tmp_0;


      if ((e | 0) === e) {
        tmp_0 = PrimitiveClasses_getInstance().intClass;
      } else {
        tmp_0 = PrimitiveClasses_getInstance().doubleClass;
      }

      tmp = tmp_0;
      break;
    case 'bigint':
      tmp = false && BigInt.asIntN(64, e) === e ? PrimitiveClasses_getInstance().longClass : PrimitiveClasses_getInstance().bigIntClass;
      break;
    case 'boolean':
      tmp = PrimitiveClasses_getInstance().booleanClass;
      break;
    case 'function':
      var tmp_1 = PrimitiveClasses_getInstance();

      tmp = tmp_1.functionClass(e.length);
      break;
    default:
      var tmp_2;
      if (isBooleanArray(e)) {
        tmp_2 = PrimitiveClasses_getInstance().booleanArrayClass;
      } else {
        if (isCharArray(e)) {
          tmp_2 = PrimitiveClasses_getInstance().charArrayClass;
        } else {
          if (isByteArray(e)) {
            tmp_2 = PrimitiveClasses_getInstance().byteArrayClass;
          } else {
            if (isShortArray(e)) {
              tmp_2 = PrimitiveClasses_getInstance().shortArrayClass;
            } else {
              if (isIntArray(e)) {
                tmp_2 = PrimitiveClasses_getInstance().intArrayClass;
              } else {
                if (isLongArray(e)) {
                  tmp_2 = PrimitiveClasses_getInstance().get_longArrayClass_v379a4_k$();
                } else {
                  if (isFloatArray(e)) {
                    tmp_2 = PrimitiveClasses_getInstance().floatArrayClass;
                  } else {
                    if (isDoubleArray(e)) {
                      tmp_2 = PrimitiveClasses_getInstance().doubleArrayClass;
                    } else {
                      if (isInterface(e, KClass)) {
                        tmp_2 = getKClass(KClass);
                      } else {
                        if (isArray(e)) {
                          tmp_2 = PrimitiveClasses_getInstance().arrayClass;
                        } else {
                          var constructor = Object.getPrototypeOf(e).constructor;
                          var tmp_3;
                          if (constructor === Object) {
                            tmp_3 = PrimitiveClasses_getInstance().anyClass;
                          } else if (constructor === Error) {
                            tmp_3 = PrimitiveClasses_getInstance().throwableClass;
                          } else {
                            var jsClass = constructor;
                            tmp_3 = getKClass(jsClass);
                          }
                          tmp_2 = tmp_3;
                        }
                      }
                    }
                  }
                }
              }
            }
          }
        }
      }

      tmp = tmp_2;
      break;
  }
  return tmp;
}
var static_init_called;
function static_init() {
  if (static_init_called)
    return Unit_instance;
  static_init_called = true;
  CharCategory_UNASSIGNED_instance = new CharCategory('UNASSIGNED', 0, 0, 'Cn');
  CharCategory_UPPERCASE_LETTER_instance = new CharCategory('UPPERCASE_LETTER', 1, 1, 'Lu');
  CharCategory_LOWERCASE_LETTER_instance = new CharCategory('LOWERCASE_LETTER', 2, 2, 'Ll');
  CharCategory_TITLECASE_LETTER_instance = new CharCategory('TITLECASE_LETTER', 3, 3, 'Lt');
  CharCategory_MODIFIER_LETTER_instance = new CharCategory('MODIFIER_LETTER', 4, 4, 'Lm');
  CharCategory_OTHER_LETTER_instance = new CharCategory('OTHER_LETTER', 5, 5, 'Lo');
  CharCategory_NON_SPACING_MARK_instance = new CharCategory('NON_SPACING_MARK', 6, 6, 'Mn');
  CharCategory_ENCLOSING_MARK_instance = new CharCategory('ENCLOSING_MARK', 7, 7, 'Me');
  CharCategory_COMBINING_SPACING_MARK_instance = new CharCategory('COMBINING_SPACING_MARK', 8, 8, 'Mc');
  CharCategory_DECIMAL_DIGIT_NUMBER_instance = new CharCategory('DECIMAL_DIGIT_NUMBER', 9, 9, 'Nd');
  CharCategory_LETTER_NUMBER_instance = new CharCategory('LETTER_NUMBER', 10, 10, 'Nl');
  CharCategory_OTHER_NUMBER_instance = new CharCategory('OTHER_NUMBER', 11, 11, 'No');
  CharCategory_SPACE_SEPARATOR_instance = new CharCategory('SPACE_SEPARATOR', 12, 12, 'Zs');
  CharCategory_LINE_SEPARATOR_instance = new CharCategory('LINE_SEPARATOR', 13, 13, 'Zl');
  CharCategory_PARAGRAPH_SEPARATOR_instance = new CharCategory('PARAGRAPH_SEPARATOR', 14, 14, 'Zp');
  CharCategory_CONTROL_instance = new CharCategory('CONTROL', 15, 15, 'Cc');
  CharCategory_FORMAT_instance = new CharCategory('FORMAT', 16, 16, 'Cf');
  CharCategory_PRIVATE_USE_instance = new CharCategory('PRIVATE_USE', 17, 18, 'Co');
  CharCategory_SURROGATE_instance = new CharCategory('SURROGATE', 18, 19, 'Cs');
  CharCategory_DASH_PUNCTUATION_instance = new CharCategory('DASH_PUNCTUATION', 19, 20, 'Pd');
  CharCategory_START_PUNCTUATION_instance = new CharCategory('START_PUNCTUATION', 20, 21, 'Ps');
  CharCategory_END_PUNCTUATION_instance = new CharCategory('END_PUNCTUATION', 21, 22, 'Pe');
  CharCategory_CONNECTOR_PUNCTUATION_instance = new CharCategory('CONNECTOR_PUNCTUATION', 22, 23, 'Pc');
  CharCategory_OTHER_PUNCTUATION_instance = new CharCategory('OTHER_PUNCTUATION', 23, 24, 'Po');
  CharCategory_MATH_SYMBOL_instance = new CharCategory('MATH_SYMBOL', 24, 25, 'Sm');
  CharCategory_CURRENCY_SYMBOL_instance = new CharCategory('CURRENCY_SYMBOL', 25, 26, 'Sc');
  CharCategory_MODIFIER_SYMBOL_instance = new CharCategory('MODIFIER_SYMBOL', 26, 27, 'Sk');
  CharCategory_OTHER_SYMBOL_instance = new CharCategory('OTHER_SYMBOL', 27, 28, 'So');
  CharCategory_INITIAL_QUOTE_PUNCTUATION_instance = new CharCategory('INITIAL_QUOTE_PUNCTUATION', 28, 29, 'Pi');
  CharCategory_FINAL_QUOTE_PUNCTUATION_instance = new CharCategory('FINAL_QUOTE_PUNCTUATION', 29, 30, 'Pf');
  if (Companion_instance_4 === VOID) {
    Companion_instance_0;
    new Companion_4();
  }
}
var CharCategory_UNASSIGNED_instance;
var CharCategory_UPPERCASE_LETTER_instance;
var CharCategory_LOWERCASE_LETTER_instance;
var CharCategory_TITLECASE_LETTER_instance;
var CharCategory_MODIFIER_LETTER_instance;
var CharCategory_OTHER_LETTER_instance;
var CharCategory_NON_SPACING_MARK_instance;
var CharCategory_ENCLOSING_MARK_instance;
var CharCategory_COMBINING_SPACING_MARK_instance;
var CharCategory_DECIMAL_DIGIT_NUMBER_instance;
var CharCategory_LETTER_NUMBER_instance;
var CharCategory_OTHER_NUMBER_instance;
var CharCategory_SPACE_SEPARATOR_instance;
var CharCategory_LINE_SEPARATOR_instance;
var CharCategory_PARAGRAPH_SEPARATOR_instance;
var CharCategory_CONTROL_instance;
var CharCategory_FORMAT_instance;
var CharCategory_PRIVATE_USE_instance;
var CharCategory_SURROGATE_instance;
var CharCategory_DASH_PUNCTUATION_instance;
var CharCategory_START_PUNCTUATION_instance;
var CharCategory_END_PUNCTUATION_instance;
var CharCategory_CONNECTOR_PUNCTUATION_instance;
var CharCategory_OTHER_PUNCTUATION_instance;
var CharCategory_MATH_SYMBOL_instance;
var CharCategory_CURRENCY_SYMBOL_instance;
var CharCategory_MODIFIER_SYMBOL_instance;
var CharCategory_OTHER_SYMBOL_instance;
var CharCategory_INITIAL_QUOTE_PUNCTUATION_instance;
var CharCategory_FINAL_QUOTE_PUNCTUATION_instance;
var Companion_instance_4;
function Companion_getInstance_4() {
  return Companion_instance_4;
}
function values() {
  static_init();
  return [CharCategory_UNASSIGNED_getInstance(), CharCategory_UPPERCASE_LETTER_getInstance(), CharCategory_LOWERCASE_LETTER_getInstance(), CharCategory_TITLECASE_LETTER_getInstance(), CharCategory_MODIFIER_LETTER_getInstance(), CharCategory_OTHER_LETTER_getInstance(), CharCategory_NON_SPACING_MARK_getInstance(), CharCategory_ENCLOSING_MARK_getInstance(), CharCategory_COMBINING_SPACING_MARK_getInstance(), CharCategory_DECIMAL_DIGIT_NUMBER_getInstance(), CharCategory_LETTER_NUMBER_getInstance(), CharCategory_OTHER_NUMBER_getInstance(), CharCategory_SPACE_SEPARATOR_getInstance(), CharCategory_LINE_SEPARATOR_getInstance(), CharCategory_PARAGRAPH_SEPARATOR_getInstance(), CharCategory_CONTROL_getInstance(), CharCategory_FORMAT_getInstance(), CharCategory_PRIVATE_USE_getInstance(), CharCategory_SURROGATE_getInstance(), CharCategory_DASH_PUNCTUATION_getInstance(), CharCategory_START_PUNCTUATION_getInstance(), CharCategory_END_PUNCTUATION_getInstance(), CharCategory_CONNECTOR_PUNCTUATION_getInstance(), CharCategory_OTHER_PUNCTUATION_getInstance(), CharCategory_MATH_SYMBOL_getInstance(), CharCategory_CURRENCY_SYMBOL_getInstance(), CharCategory_MODIFIER_SYMBOL_getInstance(), CharCategory_OTHER_SYMBOL_getInstance(), CharCategory_INITIAL_QUOTE_PUNCTUATION_getInstance(), CharCategory_FINAL_QUOTE_PUNCTUATION_getInstance()];
}
function get_entries() {
  static_init();
  if ($ENTRIES == null)
    $ENTRIES = enumEntries(values());
  return $ENTRIES;
}
var $ENTRIES;
function CharCategory_UNASSIGNED_getInstance() {
  static_init();
  return CharCategory_UNASSIGNED_instance;
}
function CharCategory_UPPERCASE_LETTER_getInstance() {
  static_init();
  return CharCategory_UPPERCASE_LETTER_instance;
}
function CharCategory_LOWERCASE_LETTER_getInstance() {
  static_init();
  return CharCategory_LOWERCASE_LETTER_instance;
}
function CharCategory_TITLECASE_LETTER_getInstance() {
  static_init();
  return CharCategory_TITLECASE_LETTER_instance;
}
function CharCategory_MODIFIER_LETTER_getInstance() {
  static_init();
  return CharCategory_MODIFIER_LETTER_instance;
}
function CharCategory_OTHER_LETTER_getInstance() {
  static_init();
  return CharCategory_OTHER_LETTER_instance;
}
function CharCategory_NON_SPACING_MARK_getInstance() {
  static_init();
  return CharCategory_NON_SPACING_MARK_instance;
}
function CharCategory_ENCLOSING_MARK_getInstance() {
  static_init();
  return CharCategory_ENCLOSING_MARK_instance;
}
function CharCategory_COMBINING_SPACING_MARK_getInstance() {
  static_init();
  return CharCategory_COMBINING_SPACING_MARK_instance;
}
function CharCategory_DECIMAL_DIGIT_NUMBER_getInstance() {
  static_init();
  return CharCategory_DECIMAL_DIGIT_NUMBER_instance;
}
function CharCategory_LETTER_NUMBER_getInstance() {
  static_init();
  return CharCategory_LETTER_NUMBER_instance;
}
function CharCategory_OTHER_NUMBER_getInstance() {
  static_init();
  return CharCategory_OTHER_NUMBER_instance;
}
function CharCategory_SPACE_SEPARATOR_getInstance() {
  static_init();
  return CharCategory_SPACE_SEPARATOR_instance;
}
function CharCategory_LINE_SEPARATOR_getInstance() {
  static_init();
  return CharCategory_LINE_SEPARATOR_instance;
}
function CharCategory_PARAGRAPH_SEPARATOR_getInstance() {
  static_init();
  return CharCategory_PARAGRAPH_SEPARATOR_instance;
}
function CharCategory_CONTROL_getInstance() {
  static_init();
  return CharCategory_CONTROL_instance;
}
function CharCategory_FORMAT_getInstance() {
  static_init();
  return CharCategory_FORMAT_instance;
}
function CharCategory_PRIVATE_USE_getInstance() {
  static_init();
  return CharCategory_PRIVATE_USE_instance;
}
function CharCategory_SURROGATE_getInstance() {
  static_init();
  return CharCategory_SURROGATE_instance;
}
function CharCategory_DASH_PUNCTUATION_getInstance() {
  static_init();
  return CharCategory_DASH_PUNCTUATION_instance;
}
function CharCategory_START_PUNCTUATION_getInstance() {
  static_init();
  return CharCategory_START_PUNCTUATION_instance;
}
function CharCategory_END_PUNCTUATION_getInstance() {
  static_init();
  return CharCategory_END_PUNCTUATION_instance;
}
function CharCategory_CONNECTOR_PUNCTUATION_getInstance() {
  static_init();
  return CharCategory_CONNECTOR_PUNCTUATION_instance;
}
function CharCategory_OTHER_PUNCTUATION_getInstance() {
  static_init();
  return CharCategory_OTHER_PUNCTUATION_instance;
}
function CharCategory_MATH_SYMBOL_getInstance() {
  static_init();
  return CharCategory_MATH_SYMBOL_instance;
}
function CharCategory_CURRENCY_SYMBOL_getInstance() {
  static_init();
  return CharCategory_CURRENCY_SYMBOL_instance;
}
function CharCategory_MODIFIER_SYMBOL_getInstance() {
  static_init();
  return CharCategory_MODIFIER_SYMBOL_instance;
}
function CharCategory_OTHER_SYMBOL_getInstance() {
  static_init();
  return CharCategory_OTHER_SYMBOL_instance;
}
function CharCategory_INITIAL_QUOTE_PUNCTUATION_getInstance() {
  static_init();
  return CharCategory_INITIAL_QUOTE_PUNCTUATION_instance;
}
function CharCategory_FINAL_QUOTE_PUNCTUATION_getInstance() {
  static_init();
  return CharCategory_FINAL_QUOTE_PUNCTUATION_instance;
}
function uppercaseChar(_this__u8e3s4) {
  var uppercase = toString(_this__u8e3s4).toUpperCase();
  return uppercase.length > 1 ? _this__u8e3s4 : charCodeAt(uppercase, 0);
}
function isHighSurrogate(_this__u8e3s4) {
  return _Char___init__impl__6a9atx(55296) <= _this__u8e3s4 ? _this__u8e3s4 <= _Char___init__impl__6a9atx(56319) : false;
}
function isWhitespace(_this__u8e3s4) {
  return isWhitespaceImpl(_this__u8e3s4);
}
function get_category(_this__u8e3s4) {
  return Companion_instance_4.valueOf_fa4488_k$(getCategoryValue(_this__u8e3s4));
}
function isLetter(_this__u8e3s4) {
  if ((_Char___init__impl__6a9atx(97) <= _this__u8e3s4 ? _this__u8e3s4 <= _Char___init__impl__6a9atx(122) : false) || (_Char___init__impl__6a9atx(65) <= _this__u8e3s4 ? _this__u8e3s4 <= _Char___init__impl__6a9atx(90) : false)) {
    return true;
  }
  if (Char__compareTo_impl_ypi4mb(_this__u8e3s4, _Char___init__impl__6a9atx(128)) < 0) {
    return false;
  }
  return isLetterImpl(_this__u8e3s4);
}
function isLetterOrDigit(_this__u8e3s4) {
  if ((_Char___init__impl__6a9atx(97) <= _this__u8e3s4 ? _this__u8e3s4 <= _Char___init__impl__6a9atx(122) : false) || (_Char___init__impl__6a9atx(65) <= _this__u8e3s4 ? _this__u8e3s4 <= _Char___init__impl__6a9atx(90) : false) || (_Char___init__impl__6a9atx(48) <= _this__u8e3s4 ? _this__u8e3s4 <= _Char___init__impl__6a9atx(57) : false)) {
    return true;
  }
  if (Char__compareTo_impl_ypi4mb(_this__u8e3s4, _Char___init__impl__6a9atx(128)) < 0) {
    return false;
  }
  return isDigitImpl(_this__u8e3s4) || isLetterImpl(_this__u8e3s4);
}
function isDigit(_this__u8e3s4) {
  if (_Char___init__impl__6a9atx(48) <= _this__u8e3s4 ? _this__u8e3s4 <= _Char___init__impl__6a9atx(57) : false) {
    return true;
  }
  if (Char__compareTo_impl_ypi4mb(_this__u8e3s4, _Char___init__impl__6a9atx(128)) < 0) {
    return false;
  }
  return isDigitImpl(_this__u8e3s4);
}
function checkRadix(radix) {
  if (!(2 <= radix ? radix <= 36 : false)) {
    throw IllegalArgumentException.new_kotlin_IllegalArgumentException_sfqr8_k$('radix ' + radix + ' was not in valid range 2..36');
  }
  return radix;
}
function toDoubleOrNull(_this__u8e3s4) {
  var this_0 = +_this__u8e3s4;
  var tmp;
  if (!(isNaN_0(this_0) && !isNaN_2(_this__u8e3s4) || (this_0 === 0.0 && isBlank(_this__u8e3s4)))) {
    tmp = this_0;
  } else {
    tmp = null;
  }
  return tmp;
}
function digitOf(char, radix) {
  var it = Char__compareTo_impl_ypi4mb(char, _Char___init__impl__6a9atx(48)) >= 0 && Char__compareTo_impl_ypi4mb(char, _Char___init__impl__6a9atx(57)) <= 0 ? Char__minus_impl_a2frrh(char, _Char___init__impl__6a9atx(48)) : Char__compareTo_impl_ypi4mb(char, _Char___init__impl__6a9atx(65)) >= 0 && Char__compareTo_impl_ypi4mb(char, _Char___init__impl__6a9atx(90)) <= 0 ? Char__minus_impl_a2frrh(char, _Char___init__impl__6a9atx(65)) + 10 | 0 : Char__compareTo_impl_ypi4mb(char, _Char___init__impl__6a9atx(97)) >= 0 && Char__compareTo_impl_ypi4mb(char, _Char___init__impl__6a9atx(122)) <= 0 ? Char__minus_impl_a2frrh(char, _Char___init__impl__6a9atx(97)) + 10 | 0 : Char__compareTo_impl_ypi4mb(char, _Char___init__impl__6a9atx(128)) < 0 ? -1 : Char__compareTo_impl_ypi4mb(char, _Char___init__impl__6a9atx(65313)) >= 0 && Char__compareTo_impl_ypi4mb(char, _Char___init__impl__6a9atx(65338)) <= 0 ? Char__minus_impl_a2frrh(char, _Char___init__impl__6a9atx(65313)) + 10 | 0 : Char__compareTo_impl_ypi4mb(char, _Char___init__impl__6a9atx(65345)) >= 0 && Char__compareTo_impl_ypi4mb(char, _Char___init__impl__6a9atx(65370)) <= 0 ? Char__minus_impl_a2frrh(char, _Char___init__impl__6a9atx(65345)) + 10 | 0 : digitToIntImpl(char);
  return it >= radix ? -1 : it;
}
function isNaN_2(_this__u8e3s4) {
  switch (_this__u8e3s4.toLowerCase()) {
    case 'nan':
    case '+nan':
    case '-nan':
      return true;
    default:
      return false;
  }
}
var Companion_instance_5;
function Companion_getInstance_5() {
  if (Companion_instance_5 === VOID)
    new Companion_5();
  return Companion_instance_5;
}
function toFlags(_this__u8e3s4, prepend) {
  return joinToString_0(_this__u8e3s4, '', prepend, VOID, VOID, VOID, toFlags$lambda);
}
function toFlags$lambda(it) {
  return it.value_1;
}
var STRING_CASE_INSENSITIVE_ORDER;
function substring(_this__u8e3s4, startIndex, endIndex) {
  _init_properties_stringJs_kt__bg7zye();
  return _this__u8e3s4.substring(startIndex, endIndex);
}
function substring_0(_this__u8e3s4, startIndex) {
  _init_properties_stringJs_kt__bg7zye();
  return _this__u8e3s4.substring(startIndex);
}
function compareTo_0(_this__u8e3s4, other, ignoreCase) {
  ignoreCase = ignoreCase === VOID ? false : ignoreCase;
  _init_properties_stringJs_kt__bg7zye();
  if (ignoreCase) {
    var n1 = _this__u8e3s4.length;
    var n2 = other.length;
    var min = Math.min(n1, n2);
    if (min === 0)
      return n1 - n2 | 0;
    var inductionVariable = 0;
    if (inductionVariable < min)
      do {
        var index = inductionVariable;
        inductionVariable = inductionVariable + 1 | 0;
        var thisChar = charCodeAt(_this__u8e3s4, index);
        var otherChar = charCodeAt(other, index);
        if (!(thisChar === otherChar)) {
          thisChar = uppercaseChar(thisChar);
          otherChar = uppercaseChar(otherChar);
          if (!(thisChar === otherChar)) {
            var this_0 = thisChar;
            var tmp$ret$2 = toString(this_0).toLowerCase();
            thisChar = charCodeAt(tmp$ret$2, 0);
            var this_1 = otherChar;
            var tmp$ret$6 = toString(this_1).toLowerCase();
            otherChar = charCodeAt(tmp$ret$6, 0);
            if (!(thisChar === otherChar)) {
              return Char__compareTo_impl_ypi4mb(thisChar, otherChar);
            }
          }
        }
      }
       while (inductionVariable < min);
    return n1 - n2 | 0;
  } else {
    return compareTo(_this__u8e3s4, other);
  }
}
function STRING_CASE_INSENSITIVE_ORDER$lambda(a, b) {
  _init_properties_stringJs_kt__bg7zye();
  return compareTo_0(a, b, true);
}
var properties_initialized_stringJs_kt_nta8o4;
function _init_properties_stringJs_kt__bg7zye() {
  if (!properties_initialized_stringJs_kt_nta8o4) {
    properties_initialized_stringJs_kt_nta8o4 = true;
    var tmp = STRING_CASE_INSENSITIVE_ORDER$lambda;
    STRING_CASE_INSENSITIVE_ORDER = new sam$kotlin_Comparator$0(tmp);
  }
}
function repeat(_this__u8e3s4, n) {
  if (!(n >= 0)) {
    var message = "Count 'n' must be non-negative, but was " + n + '.';
    throw IllegalArgumentException.new_kotlin_IllegalArgumentException_sfqr8_k$(toString_1(message));
  }
  var tmp;
  switch (n) {
    case 0:
      tmp = '';
      break;
    case 1:
      tmp = toString_1(_this__u8e3s4);
      break;
    default:
      var result = '';

      if (!(charSequenceLength(_this__u8e3s4) === 0)) {
        var s = toString_1(_this__u8e3s4);
        var count = n;
        $l$loop: while (true) {
          if ((count & 1) === 1) {
            result = result + s;
          }
          count = count >>> 1 | 0;
          if (count === 0) {
            break $l$loop;
          }
          s = s + s;
        }
      }

      return result;
  }
  return tmp;
}
function endsWith(_this__u8e3s4, suffix, ignoreCase) {
  ignoreCase = ignoreCase === VOID ? false : ignoreCase;
  if (!ignoreCase) {
    return _this__u8e3s4.endsWith(suffix);
  } else
    return regionMatches(_this__u8e3s4, _this__u8e3s4.length - suffix.length | 0, suffix, 0, suffix.length, ignoreCase);
}
function startsWith(_this__u8e3s4, prefix, ignoreCase) {
  ignoreCase = ignoreCase === VOID ? false : ignoreCase;
  if (!ignoreCase) {
    return _this__u8e3s4.startsWith(prefix, 0);
  } else
    return regionMatches(_this__u8e3s4, 0, prefix, 0, prefix.length, ignoreCase);
}
function replace(_this__u8e3s4, oldValue, newValue, ignoreCase) {
  ignoreCase = ignoreCase === VOID ? false : ignoreCase;
  var tmp2 = new RegExp(Companion_getInstance_5().escape_984trb_k$(oldValue), ignoreCase ? 'gui' : 'gu');
  var replacement = Companion_getInstance_5().nativeEscapeReplacement_5elzqg_k$(newValue);
  return _this__u8e3s4.replace(tmp2, replacement);
}
function equals_0(_this__u8e3s4, other, ignoreCase) {
  ignoreCase = ignoreCase === VOID ? false : ignoreCase;
  if (_this__u8e3s4 == null)
    return other == null;
  if (other == null)
    return false;
  if (!ignoreCase)
    return _this__u8e3s4 == other;
  if (!(_this__u8e3s4.length === other.length))
    return false;
  var inductionVariable = 0;
  var last = _this__u8e3s4.length;
  if (inductionVariable < last)
    do {
      var index = inductionVariable;
      inductionVariable = inductionVariable + 1 | 0;
      var thisChar = charCodeAt(_this__u8e3s4, index);
      var otherChar = charCodeAt(other, index);
      if (!equals_1(thisChar, otherChar, ignoreCase)) {
        return false;
      }
    }
     while (inductionVariable < last);
  return true;
}
function replace_0(_this__u8e3s4, oldChar, newChar, ignoreCase) {
  ignoreCase = ignoreCase === VOID ? false : ignoreCase;
  var tmp2 = new RegExp(Companion_getInstance_5().escape_984trb_k$(toString(oldChar)), ignoreCase ? 'gui' : 'gu');
  var replacement = toString(newChar);
  return _this__u8e3s4.replace(tmp2, replacement);
}
function regionMatches(_this__u8e3s4, thisOffset, other, otherOffset, length, ignoreCase) {
  ignoreCase = ignoreCase === VOID ? false : ignoreCase;
  return regionMatchesImpl(_this__u8e3s4, thisOffset, other, otherOffset, length, ignoreCase);
}
function AbstractCollection$toString$lambda(this$0) {
  return (it) => it === this$0 ? '(this Collection)' : toString_0(it);
}
var Companion_instance_6;
function Companion_getInstance_6() {
  return Companion_instance_6;
}
function toString_2($this, entry) {
  return toString_3($this, entry.get_key_18j28a_k$()) + '=' + toString_3($this, entry.get_value_j01efc_k$());
}
function toString_3($this, o) {
  return o === $this ? '(this Map)' : toString_0(o);
}
function implFindEntry($this, key) {
  var tmp0 = $this.get_entries_p20ztl_k$();
  var tmp$ret$0;
  $l$block: {
    var _iterator__ex2g4s = tmp0.iterator_jk1svi_k$();
    while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
      var element = _iterator__ex2g4s.next_20eer_k$();
      if (equals(element.get_key_18j28a_k$(), key)) {
        tmp$ret$0 = element;
        break $l$block;
      }
    }
    tmp$ret$0 = null;
  }
  return tmp$ret$0;
}
var Companion_instance_7;
function Companion_getInstance_7() {
  return Companion_instance_7;
}
function AbstractMap$toString$lambda(this$0) {
  return (it) => toString_2(this$0, it);
}
var Companion_instance_8;
function Companion_getInstance_8() {
  return Companion_instance_8;
}
function get_lastIndex_0(_this__u8e3s4) {
  return _this__u8e3s4.get_size_woubt6_k$() - 1 | 0;
}
function throwIndexOverflow() {
  throw ArithmeticException.new_kotlin_ArithmeticException_y2sjkx_k$('Index overflow has happened.');
}
function collectionToArrayCommonImpl(collection) {
  if (collection.isEmpty_y1axqb_k$()) {
    return [];
  }
  var size = collection.get_size_woubt6_k$();
  var destination = Array(size);
  var iterator = collection.iterator_jk1svi_k$();
  var index = 0;
  while (iterator.hasNext_bitz1p_k$()) {
    var _unary__edvuaz = index;
    index = _unary__edvuaz + 1 | 0;
    destination[_unary__edvuaz] = iterator.next_20eer_k$();
  }
  return destination;
}
function emptyList() {
  return EmptyList_getInstance();
}
function listOf_0(elements) {
  return elements.length > 0 ? asList(elements) : emptyList();
}
function listOfNotNull(elements) {
  return filterNotNull(elements);
}
function listOfNotNull_0(element) {
  return !(element == null) ? listOf(element) : emptyList();
}
function get_indices_0(_this__u8e3s4) {
  return numberRangeToNumber(0, _this__u8e3s4.get_size_woubt6_k$() - 1 | 0);
}
function mutableListOf(elements) {
  var tmp;
  if (elements.length === 0) {
    tmp = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
  } else {
    tmp = ArrayList.new_kotlin_collections_ArrayList_qfbsh5_k$(elements);
  }
  return tmp;
}
var EmptyList_instance;
function EmptyList_getInstance() {
  if (EmptyList_instance === VOID)
    new EmptyList();
  return EmptyList_instance;
}
var EmptyIterator_instance;
function EmptyIterator_getInstance() {
  return EmptyIterator_instance;
}
function optimizeReadOnlyList(_this__u8e3s4) {
  switch (_this__u8e3s4.get_size_woubt6_k$()) {
    case 0:
      return emptyList();
    case 1:
      return listOf(_this__u8e3s4.get_c1px32_k$(0));
    default:
      return _this__u8e3s4;
  }
}
function throwCountOverflow() {
  throw ArithmeticException.new_kotlin_ArithmeticException_y2sjkx_k$('Count overflow has happened.');
}
function collectionSizeOrDefault(_this__u8e3s4, default_0) {
  var tmp;
  if (isInterface(_this__u8e3s4, Collection)) {
    tmp = _this__u8e3s4.get_size_woubt6_k$();
  } else {
    tmp = default_0;
  }
  return tmp;
}
function collectionSizeOrNull(_this__u8e3s4) {
  var tmp;
  if (isInterface(_this__u8e3s4, Collection)) {
    tmp = _this__u8e3s4.get_size_woubt6_k$();
  } else {
    tmp = null;
  }
  return tmp;
}
function emptyMap() {
  var tmp = EmptyMap_getInstance();
  return isInterface(tmp, KtMap) ? tmp : THROW_CCE();
}
function mapOf_0(pairs) {
  return pairs.length > 0 ? toMap_0(pairs, LinkedHashMap.new_kotlin_collections_LinkedHashMap_31p40q_k$(mapCapacity(pairs.length))) : emptyMap();
}
function toMap(_this__u8e3s4) {
  if (isInterface(_this__u8e3s4, Collection)) {
    var tmp;
    switch (_this__u8e3s4.get_size_woubt6_k$()) {
      case 0:
        tmp = emptyMap();
        break;
      case 1:
        var tmp_0;
        if (isInterface(_this__u8e3s4, KtList)) {
          tmp_0 = _this__u8e3s4.get_c1px32_k$(0);
        } else {
          tmp_0 = _this__u8e3s4.iterator_jk1svi_k$().next_20eer_k$();
        }

        tmp = mapOf(tmp_0);
        break;
      default:
        tmp = toMap_1(_this__u8e3s4, LinkedHashMap.new_kotlin_collections_LinkedHashMap_31p40q_k$(mapCapacity(_this__u8e3s4.get_size_woubt6_k$())));
        break;
    }
    return tmp;
  }
  return optimizeReadOnlyMap(toMap_1(_this__u8e3s4, LinkedHashMap.new_kotlin_collections_LinkedHashMap_ga0any_k$()));
}
function plus_2(_this__u8e3s4, pairs) {
  var tmp;
  if (_this__u8e3s4.isEmpty_y1axqb_k$()) {
    tmp = toMap(pairs);
  } else {
    var this_0 = LinkedHashMap.new_kotlin_collections_LinkedHashMap_40dkn3_k$(_this__u8e3s4);
    putAll(this_0, pairs);
    tmp = this_0;
  }
  return tmp;
}
function plus_3(_this__u8e3s4, pair) {
  var tmp;
  if (_this__u8e3s4.isEmpty_y1axqb_k$()) {
    tmp = mapOf(pair);
  } else {
    var this_0 = LinkedHashMap.new_kotlin_collections_LinkedHashMap_40dkn3_k$(_this__u8e3s4);
    this_0.put_4fpzoq_k$(pair.first_1, pair.second_1);
    tmp = this_0;
  }
  return tmp;
}
var EmptyMap_instance;
function EmptyMap_getInstance() {
  if (EmptyMap_instance === VOID)
    new EmptyMap();
  return EmptyMap_instance;
}
function toMap_0(_this__u8e3s4, destination) {
  putAll_0(destination, _this__u8e3s4);
  return destination;
}
function toMap_1(_this__u8e3s4, destination) {
  putAll(destination, _this__u8e3s4);
  return destination;
}
function optimizeReadOnlyMap(_this__u8e3s4) {
  var tmp;
  switch (_this__u8e3s4.get_size_woubt6_k$()) {
    case 0:
      tmp = emptyMap();
      break;
    case 1:

      tmp = _this__u8e3s4;
      break;
    default:
      tmp = _this__u8e3s4;
      break;
  }
  return tmp;
}
function putAll(_this__u8e3s4, pairs) {
  var _iterator__ex2g4s = pairs.iterator_jk1svi_k$();
  while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
    var _destruct__k2r9zo = _iterator__ex2g4s.next_20eer_k$();
    var key = _destruct__k2r9zo.component1_7eebsc_k$();
    var value = _destruct__k2r9zo.component2_7eebsb_k$();
    _this__u8e3s4.put_4fpzoq_k$(key, value);
  }
}
function putAll_0(_this__u8e3s4, pairs) {
  var inductionVariable = 0;
  var last = pairs.length;
  while (inductionVariable < last) {
    var _destruct__k2r9zo = pairs[inductionVariable];
    inductionVariable = inductionVariable + 1 | 0;
    var key = _destruct__k2r9zo.component1_7eebsc_k$();
    var value = _destruct__k2r9zo.component2_7eebsb_k$();
    _this__u8e3s4.put_4fpzoq_k$(key, value);
  }
}
function hashMapOf(pairs) {
  var this_0 = HashMap.new_kotlin_collections_HashMap_5ewlp_k$(mapCapacity(pairs.length));
  putAll_0(this_0, pairs);
  return this_0;
}
function removeAll(_this__u8e3s4, predicate) {
  return filterInPlace(_this__u8e3s4, predicate, true);
}
function removeAll_0(_this__u8e3s4, predicate) {
  return filterInPlace_0(_this__u8e3s4, predicate, true);
}
function filterInPlace(_this__u8e3s4, predicate, predicateResultToRemove) {
  if (!isInterface(_this__u8e3s4, RandomAccess)) {
    return filterInPlace_0(isInterface(_this__u8e3s4, MutableIterable) ? _this__u8e3s4 : THROW_CCE(), predicate, predicateResultToRemove);
  }
  var writeIndex = 0;
  var inductionVariable = 0;
  var last = get_lastIndex_0(_this__u8e3s4);
  if (inductionVariable <= last)
    $l$loop: do {
      var readIndex = inductionVariable;
      inductionVariable = inductionVariable + 1 | 0;
      var element = _this__u8e3s4.get_c1px32_k$(readIndex);
      if (predicate(element) === predicateResultToRemove)
        continue $l$loop;
      if (!(writeIndex === readIndex)) {
        _this__u8e3s4.set_82063s_k$(writeIndex, element);
      }
      writeIndex = writeIndex + 1 | 0;
    }
     while (!(readIndex === last));
  if (writeIndex < _this__u8e3s4.get_size_woubt6_k$()) {
    var inductionVariable_0 = get_lastIndex_0(_this__u8e3s4);
    var last_0 = writeIndex;
    if (last_0 <= inductionVariable_0)
      do {
        var removeIndex = inductionVariable_0;
        inductionVariable_0 = inductionVariable_0 + -1 | 0;
        _this__u8e3s4.removeAt_6niowx_k$(removeIndex);
      }
       while (!(removeIndex === last_0));
    return true;
  } else {
    return false;
  }
}
function filterInPlace_0(_this__u8e3s4, predicate, predicateResultToRemove) {
  var result = false;
  var $this$with = _this__u8e3s4.iterator_jk1svi_k$();
  while ($this$with.hasNext_bitz1p_k$())
    if (predicate($this$with.next_20eer_k$()) === predicateResultToRemove) {
      $this$with.remove_ldkf9o_k$();
      result = true;
    }
  return result;
}
function addAll(_this__u8e3s4, elements) {
  if (isInterface(elements, Collection))
    return _this__u8e3s4.addAll_h3ej1q_k$(elements);
  else {
    var result = false;
    var _iterator__ex2g4s = elements.iterator_jk1svi_k$();
    while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
      var item = _iterator__ex2g4s.next_20eer_k$();
      if (_this__u8e3s4.add_utx5q5_k$(item))
        result = true;
    }
    return result;
  }
}
function convertToListIfNotCollection(_this__u8e3s4) {
  var tmp;
  if (isInterface(_this__u8e3s4, Collection)) {
    tmp = _this__u8e3s4;
  } else {
    tmp = toList(_this__u8e3s4);
  }
  return tmp;
}
function asReversed(_this__u8e3s4) {
  return ReversedList.new_kotlin_collections_ReversedList_nxg1ju_k$(_this__u8e3s4);
}
function reverseElementIndex(_this__u8e3s4, index) {
  var tmp;
  if (0 <= index ? index <= get_lastIndex_0(_this__u8e3s4) : false) {
    tmp = get_lastIndex_0(_this__u8e3s4) - index | 0;
  } else {
    throw IndexOutOfBoundsException.new_kotlin_IndexOutOfBoundsException_ddr8db_k$('Element index ' + index + ' must be in range [' + numberRangeToNumber(0, get_lastIndex_0(_this__u8e3s4)).toString() + '].');
  }
  return tmp;
}
function reversePositionIndex(_this__u8e3s4, index) {
  var tmp;
  if (0 <= index ? index <= _this__u8e3s4.get_size_woubt6_k$() : false) {
    tmp = _this__u8e3s4.get_size_woubt6_k$() - index | 0;
  } else {
    throw IndexOutOfBoundsException.new_kotlin_IndexOutOfBoundsException_ddr8db_k$('Position index ' + index + ' must be in range [' + numberRangeToNumber(0, _this__u8e3s4.get_size_woubt6_k$()).toString() + '].');
  }
  return tmp;
}
function reverseIteratorIndex(_this__u8e3s4, index) {
  return get_lastIndex_0(_this__u8e3s4) - index | 0;
}
function generateSequence(seed, nextFunction) {
  var tmp;
  if (seed == null) {
    tmp = EmptySequence_instance;
  } else {
    tmp = new GeneratorSequence(generateSequence$lambda(seed), nextFunction);
  }
  return tmp;
}
function calcNext($this) {
  if ($this.iterator_1.hasNext_bitz1p_k$()) {
    var item = $this.iterator_1.next_20eer_k$();
    if ($this.this$0__1.predicate_1(item)) {
      $this.nextState_1 = 1;
      $this.nextItem_1 = item;
      return Unit_instance;
    }
  }
  $this.nextState_1 = 0;
}
var EmptySequence_instance;
function EmptySequence_getInstance() {
  return EmptySequence_instance;
}
function calcNext_0($this) {
  $this.nextItem_1 = $this.nextState_1 === -2 ? $this.this$0__1.getInitialValue_1() : $this.this$0__1.getNextValue_1(ensureNotNull($this.nextItem_1));
  $this.nextState_1 = $this.nextItem_1 == null ? 0 : 1;
}
function generateSequence$lambda($seed) {
  return () => $seed;
}
function setOf_0(elements) {
  return toSet(elements);
}
function emptySet() {
  return EmptySet_getInstance();
}
var EmptySet_instance;
function EmptySet_getInstance() {
  if (EmptySet_instance === VOID)
    new EmptySet();
  return EmptySet_instance;
}
function optimizeReadOnlySet(_this__u8e3s4) {
  switch (_this__u8e3s4.get_size_woubt6_k$()) {
    case 0:
      return emptySet();
    case 1:
      return setOf(_this__u8e3s4.iterator_jk1svi_k$().next_20eer_k$());
    default:
      return _this__u8e3s4;
  }
}
function hashSetOf(elements) {
  return toCollection(elements, HashSet.new_kotlin_collections_HashSet_9nbh5e_k$(mapCapacity(elements.length)));
}
function compareValues(a, b) {
  if (a == null)
    return b == null ? 0 : -1;
  if (b == null)
    return 1;
  return compareTo((!(a == null) ? isComparable(a) : false) ? a : THROW_CCE(), b);
}
function enumEntries(entries) {
  return EnumEntriesList.new_kotlin_enums_EnumEntriesList_dxc840_k$(entries);
}
function getProgressionLastElement(start, end, step) {
  var tmp;
  if (step > 0) {
    tmp = start >= end ? end : end - differenceModulo(end, start, step) | 0;
  } else if (step < 0) {
    tmp = start <= end ? end : end + differenceModulo(start, end, -step | 0) | 0;
  } else {
    throw IllegalArgumentException.new_kotlin_IllegalArgumentException_sfqr8_k$('Step is zero.');
  }
  return tmp;
}
function differenceModulo(a, b, c) {
  return mod(mod(a, c) - mod(b, c) | 0, c);
}
function mod(a, b) {
  var mod = a % b | 0;
  return mod >= 0 ? mod : mod + b | 0;
}
var Companion_instance_9;
function Companion_getInstance_9() {
  if (Companion_instance_9 === VOID) {
    Companion_instance_10;
    new Companion_9();
  }
  return Companion_instance_9;
}
var Companion_instance_10;
function Companion_getInstance_10() {
  return Companion_instance_10;
}
function rangeTo(_this__u8e3s4, that) {
  return new ClosedDoubleRange(_this__u8e3s4, that);
}
function checkStepIsPositive(isPositive, step) {
  if (!isPositive)
    throw IllegalArgumentException.new_kotlin_IllegalArgumentException_sfqr8_k$('Step must be positive, was: ' + toString_1(step) + '.');
}
function appendElement(_this__u8e3s4, element, transform) {
  if (!(transform == null))
    _this__u8e3s4.append_jgojdo_k$(transform(element));
  else {
    if (element == null ? true : isCharSequence(element))
      _this__u8e3s4.append_jgojdo_k$(element);
    else {
      if (element instanceof Char)
        _this__u8e3s4.append_58al37_k$(element.value_1);
      else {
        _this__u8e3s4.append_jgojdo_k$(toString_1(element));
      }
    }
  }
}
function isSurrogate(_this__u8e3s4) {
  return _Char___init__impl__6a9atx(55296) <= _this__u8e3s4 ? _this__u8e3s4 <= _Char___init__impl__6a9atx(57343) : false;
}
function equals_1(_this__u8e3s4, other, ignoreCase) {
  ignoreCase = ignoreCase === VOID ? false : ignoreCase;
  if (_this__u8e3s4 === other)
    return true;
  if (!ignoreCase)
    return false;
  var thisUpper = uppercaseChar(_this__u8e3s4);
  var otherUpper = uppercaseChar(other);
  var tmp;
  if (thisUpper === otherUpper) {
    tmp = true;
  } else {
    var tmp$ret$1 = toString(thisUpper).toLowerCase();
    var tmp_0 = charCodeAt(tmp$ret$1, 0);
    var tmp$ret$5 = toString(otherUpper).toLowerCase();
    tmp = tmp_0 === charCodeAt(tmp$ret$5, 0);
  }
  return tmp;
}
function get_indices_1(_this__u8e3s4) {
  return numberRangeToNumber(0, charSequenceLength(_this__u8e3s4) - 1 | 0);
}
function contains_2(_this__u8e3s4, other, ignoreCase) {
  ignoreCase = ignoreCase === VOID ? false : ignoreCase;
  var tmp;
  if (typeof other === 'string') {
    tmp = indexOf_2(_this__u8e3s4, other, VOID, ignoreCase) >= 0;
  } else {
    tmp = indexOf_3(_this__u8e3s4, other, 0, charSequenceLength(_this__u8e3s4), ignoreCase) >= 0;
  }
  return tmp;
}
function isBlank(_this__u8e3s4) {
  var tmp$ret$0;
  $l$block: {
    var inductionVariable = 0;
    while (inductionVariable < charSequenceLength(_this__u8e3s4)) {
      var element = charSequenceGet(_this__u8e3s4, inductionVariable);
      inductionVariable = inductionVariable + 1 | 0;
      if (!isWhitespace(element)) {
        tmp$ret$0 = false;
        break $l$block;
      }
    }
    tmp$ret$0 = true;
  }
  return tmp$ret$0;
}
function contains_3(_this__u8e3s4, char, ignoreCase) {
  ignoreCase = ignoreCase === VOID ? false : ignoreCase;
  return indexOf_1(_this__u8e3s4, char, VOID, ignoreCase) >= 0;
}
function indexOf_1(_this__u8e3s4, char, startIndex, ignoreCase) {
  startIndex = startIndex === VOID ? 0 : startIndex;
  ignoreCase = ignoreCase === VOID ? false : ignoreCase;
  var tmp;
  var tmp_0;
  if (ignoreCase) {
    tmp_0 = true;
  } else {
    tmp_0 = !(typeof _this__u8e3s4 === 'string');
  }
  if (tmp_0) {
    var tmp$ret$0 = charArrayOf([char]);
    tmp = indexOfAny(_this__u8e3s4, tmp$ret$0, startIndex, ignoreCase);
  } else {
    var str = toString(char);
    tmp = _this__u8e3s4.indexOf(str, startIndex);
  }
  return tmp;
}
function padStart(_this__u8e3s4, length, padChar) {
  padChar = padChar === VOID ? _Char___init__impl__6a9atx(32) : padChar;
  return toString_1(padStart_0(isCharSequence(_this__u8e3s4) ? _this__u8e3s4 : THROW_CCE(), length, padChar));
}
function get_lastIndex_1(_this__u8e3s4) {
  return charSequenceLength(_this__u8e3s4) - 1 | 0;
}
function indexOf_2(_this__u8e3s4, string, startIndex, ignoreCase) {
  startIndex = startIndex === VOID ? 0 : startIndex;
  ignoreCase = ignoreCase === VOID ? false : ignoreCase;
  var tmp;
  var tmp_0;
  if (ignoreCase) {
    tmp_0 = true;
  } else {
    tmp_0 = !(typeof _this__u8e3s4 === 'string');
  }
  if (tmp_0) {
    tmp = indexOf_3(_this__u8e3s4, string, startIndex, charSequenceLength(_this__u8e3s4), ignoreCase);
  } else {
    tmp = _this__u8e3s4.indexOf(string, startIndex);
  }
  return tmp;
}
function indexOf_3(_this__u8e3s4, other, startIndex, endIndex, ignoreCase, last) {
  last = last === VOID ? false : last;
  var indices = !last ? numberRangeToNumber(coerceAtLeast(startIndex, 0), coerceAtMost(endIndex, charSequenceLength(_this__u8e3s4))) : downTo(coerceAtMost(startIndex, get_lastIndex_1(_this__u8e3s4)), coerceAtLeast(endIndex, 0));
  var tmp;
  if (typeof _this__u8e3s4 === 'string') {
    tmp = typeof other === 'string';
  } else {
    tmp = false;
  }
  if (tmp) {
    var inductionVariable = indices.first_1;
    var last_0 = indices.last_1;
    var step = indices.step_1;
    if (step > 0 && inductionVariable <= last_0 || (step < 0 && last_0 <= inductionVariable))
      do {
        var index = inductionVariable;
        inductionVariable = inductionVariable + step | 0;
        if (regionMatches(other, 0, _this__u8e3s4, index, other.length, ignoreCase))
          return index;
      }
       while (!(index === last_0));
  } else {
    var inductionVariable_0 = indices.first_1;
    var last_1 = indices.last_1;
    var step_0 = indices.step_1;
    if (step_0 > 0 && inductionVariable_0 <= last_1 || (step_0 < 0 && last_1 <= inductionVariable_0))
      do {
        var index_0 = inductionVariable_0;
        inductionVariable_0 = inductionVariable_0 + step_0 | 0;
        if (regionMatchesImpl(other, 0, _this__u8e3s4, index_0, charSequenceLength(other), ignoreCase))
          return index_0;
      }
       while (!(index_0 === last_1));
  }
  return -1;
}
function indexOfAny(_this__u8e3s4, chars, startIndex, ignoreCase) {
  startIndex = startIndex === VOID ? 0 : startIndex;
  ignoreCase = ignoreCase === VOID ? false : ignoreCase;
  var tmp;
  if (!ignoreCase && chars.length === 1) {
    tmp = typeof _this__u8e3s4 === 'string';
  } else {
    tmp = false;
  }
  if (tmp) {
    var char = single(chars);
    var str = toString(char);
    return _this__u8e3s4.indexOf(str, startIndex);
  }
  var inductionVariable = coerceAtLeast(startIndex, 0);
  var last = get_lastIndex_1(_this__u8e3s4);
  if (inductionVariable <= last)
    do {
      var index = inductionVariable;
      inductionVariable = inductionVariable + 1 | 0;
      var charAtIndex = charSequenceGet(_this__u8e3s4, index);
      var tmp$ret$3;
      $l$block: {
        var inductionVariable_0 = 0;
        var last_0 = chars.length;
        while (inductionVariable_0 < last_0) {
          var element = chars[inductionVariable_0];
          inductionVariable_0 = inductionVariable_0 + 1 | 0;
          if (equals_1(element, charAtIndex, ignoreCase)) {
            tmp$ret$3 = true;
            break $l$block;
          }
        }
        tmp$ret$3 = false;
      }
      if (tmp$ret$3)
        return index;
    }
     while (!(index === last));
  return -1;
}
function padStart_0(_this__u8e3s4, length, padChar) {
  padChar = padChar === VOID ? _Char___init__impl__6a9atx(32) : padChar;
  if (length < 0)
    throw IllegalArgumentException.new_kotlin_IllegalArgumentException_sfqr8_k$('Desired length ' + length + ' is less than zero.');
  if (length <= charSequenceLength(_this__u8e3s4))
    return charSequenceSubSequence(_this__u8e3s4, 0, charSequenceLength(_this__u8e3s4));
  var sb = StringBuilder.new_kotlin_text_StringBuilder_wcb3z_k$(length);
  var inductionVariable = 1;
  var last = length - charSequenceLength(_this__u8e3s4) | 0;
  if (inductionVariable <= last)
    do {
      var i = inductionVariable;
      inductionVariable = inductionVariable + 1 | 0;
      sb.append_58al37_k$(padChar);
    }
     while (!(i === last));
  sb.append_jgojdo_k$(_this__u8e3s4);
  return sb;
}
function regionMatchesImpl(_this__u8e3s4, thisOffset, other, otherOffset, length, ignoreCase) {
  if (otherOffset < 0 || thisOffset < 0 || thisOffset > (charSequenceLength(_this__u8e3s4) - length | 0) || otherOffset > (charSequenceLength(other) - length | 0)) {
    return false;
  }
  var inductionVariable = 0;
  if (inductionVariable < length)
    do {
      var index = inductionVariable;
      inductionVariable = inductionVariable + 1 | 0;
      if (!equals_1(charSequenceGet(_this__u8e3s4, thisOffset + index | 0), charSequenceGet(other, otherOffset + index | 0), ignoreCase))
        return false;
    }
     while (inductionVariable < length);
  return true;
}
function get_POWERS_OF_TEN() {
  _init_properties_Instant_kt__2myitt();
  return POWERS_OF_TEN;
}
var POWERS_OF_TEN;
function get_asciiDigitPositionsInIsoStringAfterYear() {
  _init_properties_Instant_kt__2myitt();
  return asciiDigitPositionsInIsoStringAfterYear;
}
var asciiDigitPositionsInIsoStringAfterYear;
function get_colonsInIsoOffsetString() {
  _init_properties_Instant_kt__2myitt();
  return colonsInIsoOffsetString;
}
var colonsInIsoOffsetString;
function get_asciiDigitsInIsoOffsetString() {
  _init_properties_Instant_kt__2myitt();
  return asciiDigitsInIsoOffsetString;
}
var asciiDigitsInIsoOffsetString;
var Companion_instance_11;
function Companion_getInstance_11() {
  if (Companion_instance_11 === VOID)
    new Companion_11();
  return Companion_instance_11;
}
function formatIso(instant) {
  _init_properties_Instant_kt__2myitt();
  var this_0 = StringBuilder.new_kotlin_text_StringBuilder_u46mrb_k$();
  var ldt = Companion_instance_12.fromInstant_a5f29v_k$(instant);
  var number = ldt.year_1;
  if (abs_1(number) < 1000) {
    var innerBuilder = StringBuilder.new_kotlin_text_StringBuilder_u46mrb_k$();
    if (number >= 0) {
      innerBuilder.append_uppzia_k$(number + 10000 | 0).deleteAt_mq1vvq_k$(0);
    } else {
      innerBuilder.append_uppzia_k$(number - 10000 | 0).deleteAt_mq1vvq_k$(1);
    }
    this_0.append_jgojdo_k$(innerBuilder);
  } else {
    if (number >= 10000) {
      this_0.append_58al37_k$(_Char___init__impl__6a9atx(43));
    }
    this_0.append_uppzia_k$(number);
  }
  this_0.append_58al37_k$(_Char___init__impl__6a9atx(45));
  formatIso$appendTwoDigits(this_0, this_0, ldt.month_1);
  this_0.append_58al37_k$(_Char___init__impl__6a9atx(45));
  formatIso$appendTwoDigits(this_0, this_0, ldt.day_1);
  this_0.append_58al37_k$(_Char___init__impl__6a9atx(84));
  formatIso$appendTwoDigits(this_0, this_0, ldt.hour_1);
  this_0.append_58al37_k$(_Char___init__impl__6a9atx(58));
  formatIso$appendTwoDigits(this_0, this_0, ldt.minute_1);
  this_0.append_58al37_k$(_Char___init__impl__6a9atx(58));
  formatIso$appendTwoDigits(this_0, this_0, ldt.second_1);
  if (!(ldt.nanosecond_1 === 0)) {
    this_0.append_58al37_k$(_Char___init__impl__6a9atx(46));
    var zerosToStrip = 0;
    while ((ldt.nanosecond_1 % get_POWERS_OF_TEN()[zerosToStrip + 1 | 0] | 0) === 0) {
      zerosToStrip = zerosToStrip + 1 | 0;
    }
    zerosToStrip = zerosToStrip - (zerosToStrip % 3 | 0) | 0;
    var numberToOutput = ldt.nanosecond_1 / get_POWERS_OF_TEN()[zerosToStrip] | 0;
    this_0.append_22ad7x_k$(substring_0((numberToOutput + get_POWERS_OF_TEN()[9 - zerosToStrip | 0] | 0).toString(), 1));
  }
  this_0.append_58al37_k$(_Char___init__impl__6a9atx(90));
  return this_0.toString();
}
function parseIso(isoString) {
  _init_properties_Instant_kt__2myitt();
  var s = isoString;
  var i = 0;
  if (charSequenceLength(s) === 0) {
    return new Failure('An empty string is not a valid Instant', isoString);
  }
  var c = charSequenceGet(s, i);
  var tmp;
  if (c === _Char___init__impl__6a9atx(43) || c === _Char___init__impl__6a9atx(45)) {
    i = i + 1 | 0;
    tmp = c;
  } else {
    tmp = _Char___init__impl__6a9atx(32);
  }
  var yearSign = tmp;
  var yearStart = i;
  var absYear = 0;
  $l$loop: while (true) {
    var tmp_0;
    if (i < charSequenceLength(s)) {
      var containsArg = charSequenceGet(s, i);
      tmp_0 = _Char___init__impl__6a9atx(48) <= containsArg ? containsArg <= _Char___init__impl__6a9atx(57) : false;
    } else {
      tmp_0 = false;
    }
    if (!tmp_0) {
      break $l$loop;
    }
    absYear = imul_0(absYear, 10) + Char__minus_impl_a2frrh(charSequenceGet(s, i), _Char___init__impl__6a9atx(48)) | 0;
    i = i + 1 | 0;
  }
  var yearStrLength = i - yearStart | 0;
  var tmp_1;
  if (yearStrLength > 10) {
    return parseIso$parseFailure(isoString, 'Expected at most 10 digits for the year number, got ' + yearStrLength + ' digits');
  } else if (yearStrLength === 10 && Char__compareTo_impl_ypi4mb(charSequenceGet(s, yearStart), _Char___init__impl__6a9atx(50)) >= 0) {
    return parseIso$parseFailure(isoString, 'Expected at most 9 digits for the year number or year 1000000000, got ' + yearStrLength + ' digits');
  } else if (yearStrLength < 4) {
    return parseIso$parseFailure(isoString, 'The year number must be padded to 4 digits, got ' + yearStrLength + ' digits');
  } else {
    if (yearSign === _Char___init__impl__6a9atx(43) && yearStrLength === 4) {
      return parseIso$parseFailure(isoString, "The '+' sign at the start is only valid for year numbers longer than 4 digits");
    }
    if (yearSign === _Char___init__impl__6a9atx(32) && !(yearStrLength === 4)) {
      return parseIso$parseFailure(isoString, "A '+' or '-' sign is required for year numbers longer than 4 digits");
    }
    tmp_1 = yearSign === _Char___init__impl__6a9atx(45) ? -absYear | 0 : absYear;
  }
  var year = tmp_1;
  if (charSequenceLength(s) < (i + 16 | 0)) {
    return parseIso$parseFailure(isoString, 'The input string is too short');
  }
  var tmp_2 = i;
  var tmp0_safe_receiver = parseIso$expect(isoString, "'-'", tmp_2, parseIso$lambda);
  if (tmp0_safe_receiver == null)
    null;
  else {
    return tmp0_safe_receiver;
  }
  var tmp_3 = i + 3 | 0;
  var tmp1_safe_receiver = parseIso$expect(isoString, "'-'", tmp_3, parseIso$lambda_0);
  if (tmp1_safe_receiver == null)
    null;
  else {
    return tmp1_safe_receiver;
  }
  var tmp_4 = i + 6 | 0;
  var tmp2_safe_receiver = parseIso$expect(isoString, "'T' or 't'", tmp_4, parseIso$lambda_1);
  if (tmp2_safe_receiver == null)
    null;
  else {
    return tmp2_safe_receiver;
  }
  var tmp_5 = i + 9 | 0;
  var tmp3_safe_receiver = parseIso$expect(isoString, "':'", tmp_5, parseIso$lambda_2);
  if (tmp3_safe_receiver == null)
    null;
  else {
    return tmp3_safe_receiver;
  }
  var tmp_6 = i + 12 | 0;
  var tmp4_safe_receiver = parseIso$expect(isoString, "':'", tmp_6, parseIso$lambda_3);
  if (tmp4_safe_receiver == null)
    null;
  else {
    return tmp4_safe_receiver;
  }
  var indexedObject = get_asciiDigitPositionsInIsoStringAfterYear();
  var inductionVariable = 0;
  var last = indexedObject.length;
  while (inductionVariable < last) {
    var j = indexedObject[inductionVariable];
    inductionVariable = inductionVariable + 1 | 0;
    var tmp_7 = i + j | 0;
    var tmp5_safe_receiver = parseIso$expect(isoString, 'an ASCII digit', tmp_7, parseIso$lambda_4);
    if (tmp5_safe_receiver == null)
      null;
    else {
      return tmp5_safe_receiver;
    }
  }
  var month = parseIso$twoDigitNumber(s, i + 1 | 0);
  var day = parseIso$twoDigitNumber(s, i + 4 | 0);
  var hour = parseIso$twoDigitNumber(s, i + 7 | 0);
  var minute = parseIso$twoDigitNumber(s, i + 10 | 0);
  var second = parseIso$twoDigitNumber(s, i + 13 | 0);
  var tmp_8;
  if (charSequenceGet(s, i + 15 | 0) === _Char___init__impl__6a9atx(46)) {
    var fractionStart = i + 16 | 0;
    i = fractionStart;
    var fraction = 0;
    $l$loop_0: while (true) {
      var tmp_9;
      if (i < charSequenceLength(s)) {
        var containsArg_0 = charSequenceGet(s, i);
        tmp_9 = _Char___init__impl__6a9atx(48) <= containsArg_0 ? containsArg_0 <= _Char___init__impl__6a9atx(57) : false;
      } else {
        tmp_9 = false;
      }
      if (!tmp_9) {
        break $l$loop_0;
      }
      fraction = imul_0(fraction, 10) + Char__minus_impl_a2frrh(charSequenceGet(s, i), _Char___init__impl__6a9atx(48)) | 0;
      i = i + 1 | 0;
    }
    var fractionStrLength = i - fractionStart | 0;
    var tmp_10;
    if (1 <= fractionStrLength ? fractionStrLength <= 9 : false) {
      tmp_10 = imul_0(fraction, get_POWERS_OF_TEN()[9 - fractionStrLength | 0]);
    } else {
      return parseIso$parseFailure(isoString, '1..9 digits are supported for the fraction of the second, got ' + fractionStrLength + ' digits');
    }
    tmp_8 = tmp_10;
  } else {
    i = i + 15 | 0;
    tmp_8 = 0;
  }
  var nanosecond = tmp_8;
  if (i >= charSequenceLength(s)) {
    return parseIso$parseFailure(isoString, 'The UTC offset at the end of the string is missing');
  }
  var sign = charSequenceGet(s, i);
  var tmp_11;
  if (sign === _Char___init__impl__6a9atx(122) || sign === _Char___init__impl__6a9atx(90)) {
    var tmp_12;
    if (charSequenceLength(s) === (i + 1 | 0)) {
      tmp_12 = 0;
    } else {
      return parseIso$parseFailure(isoString, 'Extra text after the instant at position ' + (i + 1 | 0));
    }
    tmp_11 = tmp_12;
  } else if (sign === _Char___init__impl__6a9atx(45) || sign === _Char___init__impl__6a9atx(43)) {
    var offsetStrLength = charSequenceLength(s) - i | 0;
    if (offsetStrLength > 9) {
      var startIndex = i;
      var endIndex = charSequenceLength(s);
      var tmp$ret$13 = toString_1(charSequenceSubSequence(s, startIndex, endIndex));
      return parseIso$parseFailure(isoString, 'The UTC offset string "' + truncateForErrorMessage(tmp$ret$13, 16) + '" is too long');
    }
    if (!((offsetStrLength % 3 | 0) === 0)) {
      var startIndex_0 = i;
      var endIndex_0 = charSequenceLength(s);
      var tmp$ret$14 = toString_1(charSequenceSubSequence(s, startIndex_0, endIndex_0));
      return parseIso$parseFailure(isoString, 'Invalid UTC offset string "' + tmp$ret$14 + '"');
    }
    var indexedObject_0 = get_colonsInIsoOffsetString();
    var inductionVariable_0 = 0;
    var last_0 = indexedObject_0.length;
    $l$loop_1: while (inductionVariable_0 < last_0) {
      var j_0 = indexedObject_0[inductionVariable_0];
      inductionVariable_0 = inductionVariable_0 + 1 | 0;
      if ((i + j_0 | 0) >= charSequenceLength(s))
        break $l$loop_1;
      if (!(charSequenceGet(s, i + j_0 | 0) === _Char___init__impl__6a9atx(58)))
        return parseIso$parseFailure(isoString, "Expected ':' at index " + (i + j_0 | 0) + ", got '" + toString(charSequenceGet(s, i + j_0 | 0)) + "'");
    }
    var indexedObject_1 = get_asciiDigitsInIsoOffsetString();
    var inductionVariable_1 = 0;
    var last_1 = indexedObject_1.length;
    $l$loop_2: while (inductionVariable_1 < last_1) {
      var j_1 = indexedObject_1[inductionVariable_1];
      inductionVariable_1 = inductionVariable_1 + 1 | 0;
      if ((i + j_1 | 0) >= charSequenceLength(s))
        break $l$loop_2;
      var containsArg_1 = charSequenceGet(s, i + j_1 | 0);
      if (!(_Char___init__impl__6a9atx(48) <= containsArg_1 ? containsArg_1 <= _Char___init__impl__6a9atx(57) : false))
        return parseIso$parseFailure(isoString, 'Expected an ASCII digit at index ' + (i + j_1 | 0) + ", got '" + toString(charSequenceGet(s, i + j_1 | 0)) + "'");
    }
    var offsetHour = parseIso$twoDigitNumber(s, i + 1 | 0);
    var tmp_13;
    if (offsetStrLength > 3) {
      tmp_13 = parseIso$twoDigitNumber(s, i + 4 | 0);
    } else {
      tmp_13 = 0;
    }
    var offsetMinute = tmp_13;
    var tmp_14;
    if (offsetStrLength > 6) {
      tmp_14 = parseIso$twoDigitNumber(s, i + 7 | 0);
    } else {
      tmp_14 = 0;
    }
    var offsetSecond = tmp_14;
    if (offsetMinute > 59) {
      return parseIso$parseFailure(isoString, 'Expected offset-minute-of-hour in 0..59, got ' + offsetMinute);
    }
    if (offsetSecond > 59) {
      return parseIso$parseFailure(isoString, 'Expected offset-second-of-minute in 0..59, got ' + offsetSecond);
    }
    if (offsetHour > 17 && !(offsetHour === 18 && offsetMinute === 0 && offsetSecond === 0)) {
      var startIndex_1 = i;
      var endIndex_1 = charSequenceLength(s);
      var tmp$ret$15 = toString_1(charSequenceSubSequence(s, startIndex_1, endIndex_1));
      return parseIso$parseFailure(isoString, 'Expected an offset in -18:00..+18:00, got ' + tmp$ret$15);
    }
    tmp_11 = imul_0((imul_0(offsetHour, 3600) + imul_0(offsetMinute, 60) | 0) + offsetSecond | 0, sign === _Char___init__impl__6a9atx(45) ? -1 : 1);
  } else {
    return parseIso$parseFailure(isoString, 'Expected the UTC offset at position ' + i + ", got '" + toString(sign) + "'");
  }
  var offsetSeconds = tmp_11;
  if (!(1 <= month ? month <= 12 : false)) {
    return parseIso$parseFailure(isoString, 'Expected a month number in 1..12, got ' + month);
  }
  if (!(1 <= day ? day <= monthLength(month, isLeapYear(year)) : false)) {
    return parseIso$parseFailure(isoString, 'Expected a valid day-of-month for month ' + month + ' of year ' + year + ', got ' + day);
  }
  if (hour > 23) {
    return parseIso$parseFailure(isoString, 'Expected hour in 0..23, got ' + hour);
  }
  if (minute > 59) {
    return parseIso$parseFailure(isoString, 'Expected minute-of-hour in 0..59, got ' + minute);
  }
  if (second > 59) {
    return parseIso$parseFailure(isoString, 'Expected second-of-minute in 0..59, got ' + second);
  }
  var this_0 = new UnboundLocalDateTime(year, month, day, hour, minute, second, nanosecond);
  var y = fromInt(this_0.year_1);
  var total = multiply(numberToLong(365), y);
  if (compare(y, new Long(0, 0)) >= 0) {
    var tmp_15 = total;
    var this_1 = add(y, fromInt(3));
    var tmp_16 = divide(this_1, fromInt(4));
    var this_2 = add(y, fromInt(99));
    var tmp$ret$24 = divide(this_2, fromInt(100));
    var tmp_17 = subtract(tmp_16, tmp$ret$24);
    var this_3 = add(y, fromInt(399));
    var tmp$ret$26 = divide(this_3, fromInt(400));
    total = add(tmp_15, add(tmp_17, tmp$ret$26));
  } else {
    var tmp_18 = total;
    var tmp_19 = divide(y, fromInt(-4));
    var tmp$ret$28 = divide(y, fromInt(-100));
    var tmp_20 = subtract(tmp_19, tmp$ret$28);
    var tmp$ret$29 = divide(y, fromInt(-400));
    total = subtract(tmp_18, add(tmp_20, tmp$ret$29));
  }
  var tmp0 = total;
  var other = (imul_0(367, this_0.month_1) - 362 | 0) / 12 | 0;
  total = add(tmp0, fromInt(other));
  var tmp0_0 = total;
  var other_0 = this_0.day_1 - 1 | 0;
  total = add(tmp0_0, fromInt(other_0));
  if (this_0.month_1 > 2) {
    var _unary__edvuaz = total;
    total = subtract(_unary__edvuaz, get_ONE());
    if (!isLeapYear(this_0.year_1)) {
      var _unary__edvuaz_0 = total;
      total = subtract(_unary__edvuaz_0, get_ONE());
    }
  }
  var this_4 = total;
  var epochDays = subtract(this_4, fromInt(719528));
  var daySeconds = (imul_0(this_0.hour_1, 3600) + imul_0(this_0.minute_1, 60) | 0) + this_0.second_1 | 0;
  var this_5 = multiply(epochDays, fromInt(86400));
  var this_6 = add(this_5, fromInt(daySeconds));
  var epochSeconds = subtract(this_6, fromInt(offsetSeconds));
  var p1 = this_0.nanosecond_1;
  return new Success(epochSeconds, p1);
}
var Companion_instance_12;
function Companion_getInstance_12() {
  return Companion_instance_12;
}
function truncateForErrorMessage(_this__u8e3s4, maxLength) {
  _init_properties_Instant_kt__2myitt();
  var tmp;
  if (charSequenceLength(_this__u8e3s4) <= maxLength) {
    tmp = toString_1(_this__u8e3s4);
  } else {
    tmp = toString_1(charSequenceSubSequence(_this__u8e3s4, 0, maxLength)) + '...';
  }
  return tmp;
}
function monthLength(_this__u8e3s4, isLeapYear) {
  _init_properties_Instant_kt__2myitt();
  switch (_this__u8e3s4) {
    case 2:
      return isLeapYear ? 29 : 28;
    case 4:
    case 6:
    case 9:
    case 11:
      return 30;
    default:
      return 31;
  }
}
function isLeapYear(year) {
  _init_properties_Instant_kt__2myitt();
  return (year & 3) === 0 && (!((year % 100 | 0) === 0) || (year % 400 | 0) === 0);
}
function formatIso$appendTwoDigits(_this__u8e3s4, $this_buildString, number) {
  if (number < 10) {
    _this__u8e3s4.append_58al37_k$(_Char___init__impl__6a9atx(48));
  }
  $this_buildString.append_uppzia_k$(number);
}
function parseIso$parseFailure($isoString, error) {
  return new Failure(error + ' when parsing an Instant from "' + truncateForErrorMessage($isoString, 64) + '"', $isoString);
}
function parseIso$expect($isoString, what, where, predicate) {
  var c = charSequenceGet($isoString, where);
  var tmp;
  if (predicate(new Char(c))) {
    tmp = null;
  } else {
    tmp = parseIso$parseFailure($isoString, 'Expected ' + what + ", but got '" + toString(c) + "' at position " + where);
  }
  return tmp;
}
function parseIso$lambda(it) {
  _init_properties_Instant_kt__2myitt();
  return equals(it, new Char(_Char___init__impl__6a9atx(45)));
}
function parseIso$lambda_0(it) {
  _init_properties_Instant_kt__2myitt();
  return equals(it, new Char(_Char___init__impl__6a9atx(45)));
}
function parseIso$lambda_1(it) {
  _init_properties_Instant_kt__2myitt();
  return equals(it, new Char(_Char___init__impl__6a9atx(84))) || equals(it, new Char(_Char___init__impl__6a9atx(116)));
}
function parseIso$lambda_2(it) {
  _init_properties_Instant_kt__2myitt();
  return equals(it, new Char(_Char___init__impl__6a9atx(58)));
}
function parseIso$lambda_3(it) {
  _init_properties_Instant_kt__2myitt();
  return equals(it, new Char(_Char___init__impl__6a9atx(58)));
}
function parseIso$lambda_4(it) {
  _init_properties_Instant_kt__2myitt();
  var containsArg = it.value_1;
  return _Char___init__impl__6a9atx(48) <= containsArg ? containsArg <= _Char___init__impl__6a9atx(57) : false;
}
function parseIso$twoDigitNumber(s, index) {
  return imul_0(Char__minus_impl_a2frrh(charSequenceGet(s, index), _Char___init__impl__6a9atx(48)), 10) + Char__minus_impl_a2frrh(charSequenceGet(s, index + 1 | 0), _Char___init__impl__6a9atx(48)) | 0;
}
var properties_initialized_Instant_kt_xip69;
function _init_properties_Instant_kt__2myitt() {
  if (!properties_initialized_Instant_kt_xip69) {
    properties_initialized_Instant_kt_xip69 = true;
    POWERS_OF_TEN = new Int32Array([1, 10, 100, 1000, 10000, 100000, 1000000, 10000000, 100000000, 1000000000]);
    asciiDigitPositionsInIsoStringAfterYear = new Int32Array([1, 2, 4, 5, 7, 8, 10, 11, 13, 14]);
    colonsInIsoOffsetString = new Int32Array([3, 6]);
    asciiDigitsInIsoOffsetString = new Int32Array([1, 2, 4, 5, 7, 8]);
  }
}
var static_init_called_0;
function static_init_0() {
  if (static_init_called_0)
    return Unit_instance;
  static_init_called_0 = true;
  LazyThreadSafetyMode_SYNCHRONIZED_instance = new LazyThreadSafetyMode('SYNCHRONIZED', 0);
  LazyThreadSafetyMode_PUBLICATION_instance = new LazyThreadSafetyMode('PUBLICATION', 1);
  LazyThreadSafetyMode_NONE_instance = new LazyThreadSafetyMode('NONE', 2);
}
var LazyThreadSafetyMode_SYNCHRONIZED_instance;
var LazyThreadSafetyMode_PUBLICATION_instance;
var LazyThreadSafetyMode_NONE_instance;
var UNINITIALIZED_VALUE_instance;
function UNINITIALIZED_VALUE_getInstance() {
  return UNINITIALIZED_VALUE_instance;
}
function LazyThreadSafetyMode_PUBLICATION_getInstance() {
  static_init_0();
  return LazyThreadSafetyMode_PUBLICATION_instance;
}
function LazyThreadSafetyMode_NONE_getInstance() {
  static_init_0();
  return LazyThreadSafetyMode_NONE_instance;
}
function to(_this__u8e3s4, that) {
  return new Pair(_this__u8e3s4, that);
}
function toList_0(_this__u8e3s4) {
  return listOf_0([_this__u8e3s4.first_1, _this__u8e3s4.second_1]);
}
function _UInt___init__impl__l7qpdl(data) {
  return data;
}
function _UInt___get_data__impl__f0vqqw($this) {
  return $this;
}
var Companion_instance_13;
function Companion_getInstance_13() {
  if (Companion_instance_13 === VOID)
    new Companion_13();
  return Companion_instance_13;
}
function UInt__compareTo_impl_yacclj($this, other) {
  return uintCompare(_UInt___get_data__impl__f0vqqw($this), _UInt___get_data__impl__f0vqqw(other));
}
function UInt__compareTo_impl_yacclj_0($this, other) {
  return UInt__compareTo_impl_yacclj($this.data_1, other instanceof UInt ? other.data_1 : THROW_CCE());
}
function UInt__toString_impl_dbgl21($this) {
  return (_UInt___get_data__impl__f0vqqw($this) >>> 0).toString();
}
function UInt__hashCode_impl_z2mhuw($this) {
  return $this;
}
function UInt__equals_impl_ffdoxg($this, other) {
  if (!(other instanceof UInt))
    return false;
  if (!($this === other.data_1))
    return false;
  return true;
}
function _UShort___init__impl__jigrne(data) {
  return data;
}
function _UShort___get_data__impl__g0245($this) {
  return $this;
}
function toUIntOrNull(_this__u8e3s4, radix) {
  checkRadix(radix);
  var length = _this__u8e3s4.length;
  if (length === 0)
    return null;
  var limit = _UInt___init__impl__l7qpdl(-1);
  var start;
  var firstChar = charCodeAt(_this__u8e3s4, 0);
  if (Char__compareTo_impl_ypi4mb(firstChar, _Char___init__impl__6a9atx(48)) < 0) {
    if (length === 1 || !(firstChar === _Char___init__impl__6a9atx(43)))
      return null;
    start = 1;
  } else {
    start = 0;
  }
  var limitForMaxRadix = _UInt___init__impl__l7qpdl(119304647);
  var limitBeforeMul = limitForMaxRadix;
  var uradix = _UInt___init__impl__l7qpdl(radix);
  var result = _UInt___init__impl__l7qpdl(0);
  var inductionVariable = start;
  if (inductionVariable < length)
    do {
      var i = inductionVariable;
      inductionVariable = inductionVariable + 1 | 0;
      var digit = digitOf(charCodeAt(_this__u8e3s4, i), radix);
      if (digit < 0)
        return null;
      var tmp0 = result;
      var other = limitBeforeMul;
      if (uintCompare(_UInt___get_data__impl__f0vqqw(tmp0), _UInt___get_data__impl__f0vqqw(other)) > 0) {
        if (equals(new UInt(limitBeforeMul), new UInt(limitForMaxRadix))) {
          limitBeforeMul = uintDivide(limit, uradix);
          var tmp0_0 = result;
          var other_0 = limitBeforeMul;
          if (uintCompare(_UInt___get_data__impl__f0vqqw(tmp0_0), _UInt___get_data__impl__f0vqqw(other_0)) > 0) {
            return null;
          }
        } else {
          return null;
        }
      }
      var this_0 = result;
      result = _UInt___init__impl__l7qpdl(imul_0(_UInt___get_data__impl__f0vqqw(this_0), _UInt___get_data__impl__f0vqqw(uradix)));
      var beforeAdding = result;
      var tmp0_1 = result;
      var other_1 = _UInt___init__impl__l7qpdl(digit);
      result = _UInt___init__impl__l7qpdl(_UInt___get_data__impl__f0vqqw(tmp0_1) + _UInt___get_data__impl__f0vqqw(other_1) | 0);
      var this_1 = result;
      if (uintCompare(_UInt___get_data__impl__f0vqqw(this_1), _UInt___get_data__impl__f0vqqw(beforeAdding)) < 0)
        return null;
    }
     while (inductionVariable < length);
  return result;
}
function serializer(_this__u8e3s4) {
  return StringSerializer_getInstance();
}
function get_elementDescriptors(_this__u8e3s4) {
  return new elementDescriptors$$inlined$Iterable$1(_this__u8e3s4);
}
var CLASS_instance;
function CLASS_getInstance() {
  if (CLASS_instance === VOID)
    new CLASS();
  return CLASS_instance;
}
var STRING_instance;
function STRING_getInstance() {
  if (STRING_instance === VOID)
    new STRING();
  return STRING_instance;
}
function InlinePrimitiveDescriptor(name, primitiveSerializer) {
  return new InlineClassDescriptor(name, new InlinePrimitiveDescriptor$1(primitiveSerializer));
}
function get_EMPTY_DESCRIPTOR_ARRAY() {
  _init_properties_Platform_common_kt__3qzecs();
  return EMPTY_DESCRIPTOR_ARRAY;
}
var EMPTY_DESCRIPTOR_ARRAY;
function compactArray(_this__u8e3s4) {
  _init_properties_Platform_common_kt__3qzecs();
  var tmp;
  if (!(_this__u8e3s4 == null || _this__u8e3s4.isEmpty_y1axqb_k$())) {
    tmp = _this__u8e3s4;
  } else {
    tmp = null;
  }
  var tmp0_safe_receiver = tmp;
  var tmp_0;
  if (tmp0_safe_receiver == null) {
    tmp_0 = null;
  } else {
    tmp_0 = copyToArray(tmp0_safe_receiver);
  }
  var tmp1_elvis_lhs = tmp_0;
  return tmp1_elvis_lhs == null ? get_EMPTY_DESCRIPTOR_ARRAY() : tmp1_elvis_lhs;
}
var properties_initialized_Platform_common_kt_i7q4ty;
function _init_properties_Platform_common_kt__3qzecs() {
  if (!properties_initialized_Platform_common_kt_i7q4ty) {
    properties_initialized_Platform_common_kt_i7q4ty = true;
    EMPTY_DESCRIPTOR_ARRAY = [];
  }
}
function _get_childSerializers__7vnyfa($this) {
  var tmp0 = $this.childSerializers$delegate_1;
  var tmp = KProperty1;
  return tmp0.get_value_j01efc_k$();
}
function _get__hashCode__tgwhef($this) {
  var tmp0 = $this._hashCode$delegate_1;
  var tmp = KProperty1;
  return tmp0.get_value_j01efc_k$();
}
function PluginGeneratedSerialDescriptor$childSerializers$delegate$lambda(this$0) {
  return () => {
    var tmp0_safe_receiver = this$0.generatedSerializer_1;
    var tmp1_elvis_lhs = tmp0_safe_receiver == null ? null : tmp0_safe_receiver.childSerializers_5ghqw5_k$();
    return tmp1_elvis_lhs == null ? get_EMPTY_SERIALIZER_ARRAY() : tmp1_elvis_lhs;
  };
}
function PluginGeneratedSerialDescriptor$_get_childSerializers_$ref_e7suca() {
  return constructCallableReference((p0) => _get_childSerializers__7vnyfa(p0), 1, 0, 0);
}
function PluginGeneratedSerialDescriptor$typeParameterDescriptors$delegate$lambda(this$0) {
  return () => {
    var tmp0_safe_receiver = this$0.generatedSerializer_1;
    var tmp1_safe_receiver = tmp0_safe_receiver == null ? null : tmp0_safe_receiver.typeParametersSerializers_fr94fx_k$();
    var tmp;
    if (tmp1_safe_receiver == null) {
      tmp = null;
    } else {
      var destination = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(tmp1_safe_receiver.length);
      var inductionVariable = 0;
      var last = tmp1_safe_receiver.length;
      while (inductionVariable < last) {
        var item = tmp1_safe_receiver[inductionVariable];
        inductionVariable = inductionVariable + 1 | 0;
        var tmp$ret$2 = item.get_descriptor_wjt6a0_k$();
        destination.add_utx5q5_k$(tmp$ret$2);
      }
      tmp = destination;
    }
    return compactArray(tmp);
  };
}
function PluginGeneratedSerialDescriptor$_get_typeParameterDescriptors_$ref_jk3pka() {
  return constructCallableReference((p0) => p0.get_typeParameterDescriptors_3o94ow_k$(), 1, 0, 1);
}
function PluginGeneratedSerialDescriptor$_hashCode$delegate$lambda(this$0) {
  return () => hashCodeImpl(this$0, this$0.get_typeParameterDescriptors_3o94ow_k$());
}
function PluginGeneratedSerialDescriptor$_get__hashCode_$ref_cmj4vz() {
  return constructCallableReference((p0) => _get__hashCode__tgwhef(p0), 1, 0, 2);
}
function hashCodeImpl(_this__u8e3s4, typeParams) {
  var result = getStringHashCode(_this__u8e3s4.get_serialName_u2rqhk_k$());
  result = imul_0(31, result) + contentHashCode(typeParams) | 0;
  var elementDescriptors = get_elementDescriptors(_this__u8e3s4);
  var accumulator = 1;
  var _iterator__ex2g4s = elementDescriptors.iterator_jk1svi_k$();
  while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
    var element = _iterator__ex2g4s.next_20eer_k$();
    var hash = accumulator;
    var tmp = imul_0(31, hash);
    var tmp0_safe_receiver = element.get_serialName_u2rqhk_k$();
    var tmp1_elvis_lhs = tmp0_safe_receiver == null ? null : hashCode_0(tmp0_safe_receiver);
    accumulator = tmp + (tmp1_elvis_lhs == null ? 0 : tmp1_elvis_lhs) | 0;
  }
  var namesHash = accumulator;
  var accumulator_0 = 1;
  var _iterator__ex2g4s_0 = elementDescriptors.iterator_jk1svi_k$();
  while (_iterator__ex2g4s_0.hasNext_bitz1p_k$()) {
    var element_0 = _iterator__ex2g4s_0.next_20eer_k$();
    var hash_0 = accumulator_0;
    var tmp_0 = imul_0(31, hash_0);
    var tmp0_safe_receiver_0 = element_0.get_kind_wop7ml_k$();
    var tmp1_elvis_lhs_0 = tmp0_safe_receiver_0 == null ? null : hashCode_0(tmp0_safe_receiver_0);
    accumulator_0 = tmp_0 + (tmp1_elvis_lhs_0 == null ? 0 : tmp1_elvis_lhs_0) | 0;
  }
  var kindHash = accumulator_0;
  result = imul_0(31, result) + namesHash | 0;
  result = imul_0(31, result) + kindHash | 0;
  return result;
}
function toStringImpl_0(_this__u8e3s4) {
  var tmp = until(0, _this__u8e3s4.get_elementsCount_288r0x_k$());
  var tmp_0 = _this__u8e3s4.get_serialName_u2rqhk_k$() + '(';
  return joinToString_0(tmp, ', ', tmp_0, ')', VOID, VOID, toStringImpl$lambda(_this__u8e3s4));
}
function toStringImpl$lambda($this_toStringImpl) {
  return (i) => $this_toStringImpl.getElementName_u4sqmf_k$(i) + ': ' + $this_toStringImpl.getElementDescriptor_ncda77_k$(i).get_serialName_u2rqhk_k$();
}
function get_EMPTY_SERIALIZER_ARRAY() {
  _init_properties_PluginHelperInterfaces_kt__xgvzfp();
  return EMPTY_SERIALIZER_ARRAY;
}
var EMPTY_SERIALIZER_ARRAY;
var properties_initialized_PluginHelperInterfaces_kt_ap8in1;
function _init_properties_PluginHelperInterfaces_kt__xgvzfp() {
  if (!properties_initialized_PluginHelperInterfaces_kt_ap8in1) {
    properties_initialized_PluginHelperInterfaces_kt_ap8in1 = true;
    EMPTY_SERIALIZER_ARRAY = [];
  }
}
var StringSerializer_instance;
function StringSerializer_getInstance() {
  if (StringSerializer_instance === VOID)
    new StringSerializer();
  return StringSerializer_instance;
}
function error($this) {
  throw IllegalStateException.new_kotlin_IllegalStateException_w47ei6_k$('Primitive descriptor ' + $this.serialName_1 + ' does not have elements');
}
function getChecked(_this__u8e3s4, index) {
  if (!(0 <= index ? index <= (_this__u8e3s4.length - 1 | 0) : false))
    throw IndexOutOfBoundsException.new_kotlin_IndexOutOfBoundsException_ddr8db_k$('Index ' + index + ' out of bounds ' + get_indices(_this__u8e3s4).toString());
  return _this__u8e3s4[index];
}
var jsonUnquotedLiteralDescriptor;
var Companion_instance_14;
function Companion_getInstance_14() {
  return Companion_instance_14;
}
var JsonNull_instance;
function JsonNull_getInstance() {
  if (JsonNull_instance === VOID)
    new JsonNull();
  return JsonNull_instance;
}
var Companion_instance_15;
function Companion_getInstance_15() {
  return Companion_instance_15;
}
function JsonPrimitive_0(value) {
  _init_properties_JsonElement_kt__7cbdc2();
  if (value == null)
    return JsonNull_getInstance();
  return new JsonLiteral(value, true);
}
function JsonPrimitive_1(value) {
  _init_properties_JsonElement_kt__7cbdc2();
  if (value == null)
    return JsonNull_getInstance();
  return new JsonLiteral(value, false);
}
function JsonPrimitive_2(value) {
  _init_properties_JsonElement_kt__7cbdc2();
  if (value == null)
    return JsonNull_getInstance();
  return new JsonLiteral(value, false);
}
var Companion_instance_16;
function Companion_getInstance_16() {
  return Companion_instance_16;
}
var Companion_instance_17;
function Companion_getInstance_17() {
  return Companion_instance_17;
}
function JsonObject$toString$lambda(_destruct__k2r9zo) {
  var k = _destruct__k2r9zo.get_key_18j28a_k$();
  var v = _destruct__k2r9zo.get_value_j01efc_k$();
  var this_0 = StringBuilder.new_kotlin_text_StringBuilder_u46mrb_k$();
  printQuoted(this_0, k);
  this_0.append_58al37_k$(_Char___init__impl__6a9atx(58));
  this_0.append_t8pm91_k$(v);
  return this_0.toString();
}
function get_booleanOrNull(_this__u8e3s4) {
  _init_properties_JsonElement_kt__7cbdc2();
  return toBooleanStrictOrNull(_this__u8e3s4.get_content_h02jrk_k$());
}
var properties_initialized_JsonElement_kt_abxy8s;
function _init_properties_JsonElement_kt__7cbdc2() {
  if (!properties_initialized_JsonElement_kt_abxy8s) {
    properties_initialized_JsonElement_kt_abxy8s = true;
    jsonUnquotedLiteralDescriptor = InlinePrimitiveDescriptor('kotlinx.serialization.json.JsonUnquotedLiteral', serializer(StringCompanionObject_instance));
  }
}
function get_ESCAPE_STRINGS() {
  _init_properties_StringOps_kt__fcy1db();
  return ESCAPE_STRINGS;
}
var ESCAPE_STRINGS;
var ESCAPE_MARKERS;
function toHexChar(i) {
  _init_properties_StringOps_kt__fcy1db();
  var d = i & 15;
  var tmp;
  if (d < 10) {
    var this_0 = _Char___init__impl__6a9atx(48);
    var tmp$ret$0 = Char__toInt_impl_vasixd(this_0);
    tmp = numberToChar(d + tmp$ret$0 | 0);
  } else {
    var tmp_0 = d - 10 | 0;
    var this_1 = _Char___init__impl__6a9atx(97);
    var tmp$ret$1 = Char__toInt_impl_vasixd(this_1);
    tmp = numberToChar(tmp_0 + tmp$ret$1 | 0);
  }
  return tmp;
}
function printQuoted(_this__u8e3s4, value) {
  _init_properties_StringOps_kt__fcy1db();
  _this__u8e3s4.append_58al37_k$(_Char___init__impl__6a9atx(34));
  var lastPos = 0;
  var inductionVariable = 0;
  var last = charSequenceLength(value) - 1 | 0;
  if (inductionVariable <= last)
    do {
      var i = inductionVariable;
      inductionVariable = inductionVariable + 1 | 0;
      var this_0 = charCodeAt(value, i);
      var c = Char__toInt_impl_vasixd(this_0);
      if (c < get_ESCAPE_STRINGS().length && !(get_ESCAPE_STRINGS()[c] == null)) {
        _this__u8e3s4.append_xdc1zw_k$(value, lastPos, i);
        _this__u8e3s4.append_22ad7x_k$(get_ESCAPE_STRINGS()[c]);
        lastPos = i + 1 | 0;
      }
    }
     while (inductionVariable <= last);
  if (!(lastPos === 0))
    _this__u8e3s4.append_xdc1zw_k$(value, lastPos, value.length);
  else
    _this__u8e3s4.append_22ad7x_k$(value);
  _this__u8e3s4.append_58al37_k$(_Char___init__impl__6a9atx(34));
}
function toBooleanStrictOrNull(_this__u8e3s4) {
  _init_properties_StringOps_kt__fcy1db();
  return equals_0(_this__u8e3s4, 'true', true) ? true : equals_0(_this__u8e3s4, 'false', true) ? false : null;
}
var properties_initialized_StringOps_kt_wzaea7;
function _init_properties_StringOps_kt__fcy1db() {
  if (!properties_initialized_StringOps_kt_wzaea7) {
    properties_initialized_StringOps_kt_wzaea7 = true;
    var this_0 = Array(93);
    var inductionVariable = 0;
    if (inductionVariable <= 31)
      do {
        var c = inductionVariable;
        inductionVariable = inductionVariable + 1 | 0;
        var c1 = toHexChar(c >> 12);
        var c2 = toHexChar(c >> 8);
        var c3 = toHexChar(c >> 4);
        var c4 = toHexChar(c);
        this_0[c] = '\\u' + toString(c1) + toString(c2) + toString(c3) + toString(c4);
      }
       while (inductionVariable <= 31);
    var this_1 = _Char___init__impl__6a9atx(34);
    this_0[Char__toInt_impl_vasixd(this_1)] = '\\"';
    var this_2 = _Char___init__impl__6a9atx(92);
    this_0[Char__toInt_impl_vasixd(this_2)] = '\\\\';
    var this_3 = _Char___init__impl__6a9atx(9);
    this_0[Char__toInt_impl_vasixd(this_3)] = '\\t';
    var this_4 = _Char___init__impl__6a9atx(8);
    this_0[Char__toInt_impl_vasixd(this_4)] = '\\b';
    var this_5 = _Char___init__impl__6a9atx(10);
    this_0[Char__toInt_impl_vasixd(this_5)] = '\\n';
    var this_6 = _Char___init__impl__6a9atx(13);
    this_0[Char__toInt_impl_vasixd(this_6)] = '\\r';
    this_0[12] = '\\f';
    ESCAPE_STRINGS = this_0;
    var this_7 = new Int8Array(93);
    var inductionVariable_0 = 0;
    if (inductionVariable_0 <= 31)
      do {
        var c_0 = inductionVariable_0;
        inductionVariable_0 = inductionVariable_0 + 1 | 0;
        this_7[c_0] = 1;
      }
       while (inductionVariable_0 <= 31);
    var this_8 = _Char___init__impl__6a9atx(34);
    var tmp = Char__toInt_impl_vasixd(this_8);
    var this_9 = _Char___init__impl__6a9atx(34);
    var tmp$ret$3 = Char__toInt_impl_vasixd(this_9);
    this_7[tmp] = toByte(tmp$ret$3);
    var this_10 = _Char___init__impl__6a9atx(92);
    var tmp_0 = Char__toInt_impl_vasixd(this_10);
    var this_11 = _Char___init__impl__6a9atx(92);
    var tmp$ret$5 = Char__toInt_impl_vasixd(this_11);
    this_7[tmp_0] = toByte(tmp$ret$5);
    var this_12 = _Char___init__impl__6a9atx(9);
    var tmp_1 = Char__toInt_impl_vasixd(this_12);
    var this_13 = _Char___init__impl__6a9atx(116);
    var tmp$ret$7 = Char__toInt_impl_vasixd(this_13);
    this_7[tmp_1] = toByte(tmp$ret$7);
    var this_14 = _Char___init__impl__6a9atx(8);
    var tmp_2 = Char__toInt_impl_vasixd(this_14);
    var this_15 = _Char___init__impl__6a9atx(98);
    var tmp$ret$9 = Char__toInt_impl_vasixd(this_15);
    this_7[tmp_2] = toByte(tmp$ret$9);
    var this_16 = _Char___init__impl__6a9atx(10);
    var tmp_3 = Char__toInt_impl_vasixd(this_16);
    var this_17 = _Char___init__impl__6a9atx(110);
    var tmp$ret$11 = Char__toInt_impl_vasixd(this_17);
    this_7[tmp_3] = toByte(tmp$ret$11);
    var this_18 = _Char___init__impl__6a9atx(13);
    var tmp_4 = Char__toInt_impl_vasixd(this_18);
    var this_19 = _Char___init__impl__6a9atx(114);
    var tmp$ret$13 = Char__toInt_impl_vasixd(this_19);
    this_7[tmp_4] = toByte(tmp$ret$13);
    var this_20 = _Char___init__impl__6a9atx(102);
    var tmp$ret$14 = Char__toInt_impl_vasixd(this_20);
    this_7[12] = toByte(tmp$ret$14);
    ESCAPE_MARKERS = this_7;
  }
}
function get_shaped() {
  _init_properties_Main_kt__xi25uv();
  return shaped;
}
var shaped;
function readAsTheApp(tree) {
  _init_properties_Main_kt__xi25uv();
  return Companion_getInstance_35().of_j3brrd_k$(element(tree));
}
function layOutAsTheApp(tree, width, height, corner, now, scheme, growth, isRightToLeft, roles, phone) {
  _init_properties_Main_kt__xi25uv();
  if (get_shaped().get_size_woubt6_k$() > 20000) {
    get_shaped().clear_j9egeb_k$();
  }
  var watch = new Watch();
  var none = new Fixed(Companion_getInstance_25().Black_1);
  var tmp = layOutAsTheApp$lambda(phone);
  var tmp_0 = new sam$com_anthropic_claude_madewidget_bitmaprenderer_layout_TextMeasurer$0(tmp);
  var tmp_1 = new Words(phone);
  var tmp_2 = new NoticeColors(none, none, none, none, none);
  var tmp_3 = layOutAsTheApp$lambda_0;
  var services = new LayoutServices(tmp_0, tmp_1, tmp_2, tmp_3, layOutAsTheApp$lambda_1(watch), false, false);
  var capacity = coerceAtLeast(mapCapacity(roles.length), 16);
  var destination = LinkedHashMap.new_kotlin_collections_LinkedHashMap_31p40q_k$(capacity);
  var inductionVariable = 0;
  var last = roles.length;
  while (inductionVariable < last) {
    var element = roles[inductionVariable];
    inductionVariable = inductionVariable + 1 | 0;
    var tmp_4 = element[0];
    var tmp_5 = typeof tmp_4 === 'string' ? tmp_4 : THROW_CCE();
    var tmp_6 = element[1];
    var tmp_7 = typeof tmp_6 === 'number' ? tmp_6 : THROW_CCE();
    var tmp_8 = element[2];
    var pair = to(tmp_5, to(tmp_7, typeof tmp_8 === 'number' ? tmp_8 : THROW_CCE()));
    destination.put_4fpzoq_k$(pair.first_1, pair.second_1);
  }
  var settings = new PaintSettings('en-US', '', false, isRightToLeft, 1.0, destination);
  var tmp_9 = new WidgetCanvas(width, height);
  var request = new PaintRequest(tmp_9, tree, null, emptyMap(), emptySet(), corner, numberToLong(now), settings, ListStyle_Scrolling_getInstance(), VOID, true);
  var mode = scheme === 'dark' ? Scheme_Dark_getInstance() : Scheme_Light_getInstance();
  var tmp_10 = new Picture(request, services, growth);
  return described(tmp_10, mode, watch, layOutAsTheApp$lambda_2(request, services, growth));
}
function claim($this, ops, path) {
  var _iterator__ex2g4s = ops.iterator_jk1svi_k$();
  while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
    var element = _iterator__ex2g4s.next_20eer_k$();
    if ($this.pathOf_1.has(element) != true) {
      $this.pathOf_1.set(element, path);
      if (element instanceof Layer) {
        claim($this, element.parts_1, path);
      }
    }
  }
  return Unit_instance;
}
function Watch$around$lambda$lambda$lambda($pass, $room, $this_wrapped, $x, $y) {
  return (share) => {
    var apart = new DrawPass($pass.scheme_1, new Box(-100000.0, -100000.0, 100000.0, 100000.0), null, new MeasureBudget());
    var it = $room.maxWidth_1 * (1 - share);
    var a = $room.minWidth_1;
    var tmp$ret$2 = Math.min(a, it);
    $this_wrapped.measure_luen6c_k$($room.copy$default_6v5nxh_k$(tmp$ret$2, it)).draw_1(apart, $x, $y);
    var tmp0 = apart.notes_1;
    var tmp$ret$3;
    $l$block_0: {
      var tmp;
      if (isInterface(tmp0, Collection)) {
        tmp = tmp0.isEmpty_y1axqb_k$();
      } else {
        tmp = false;
      }
      if (tmp) {
        tmp$ret$3 = false;
        break $l$block_0;
      }
      var _iterator__ex2g4s = tmp0.iterator_jk1svi_k$();
      while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
        var element = _iterator__ex2g4s.next_20eer_k$();
        if (endsWith(element, 'is cut')) {
          tmp$ret$3 = true;
          break $l$block_0;
        }
      }
      tmp$ret$3 = false;
    }
    return tmp$ret$3;
  };
}
function Watch$around$lambda$lambda($own, this$0, $path, $isWhole, $room, $this_wrapped) {
  return (pass, x, y) => {
    var _destruct__k2r9zo = listOf_0([pass.ops_1.get_size_woubt6_k$(), pass.notes_1.get_size_woubt6_k$(), pass.cuts_1.get_size_woubt6_k$(), pass.repairs_1.get_size_woubt6_k$()]);
    var ops = _destruct__k2r9zo.get_c1px32_k$(0);
    var notes = _destruct__k2r9zo.get_c1px32_k$(1);
    var cuts = _destruct__k2r9zo.get_c1px32_k$(2);
    var repairs = _destruct__k2r9zo.get_c1px32_k$(3);
    $own.draw_1(pass, x, y);
    claim(this$0, drop(pass.ops_1, ops), $path);
    var _iterator__ex2g4s = drop(pass.repairs_1, repairs).iterator_jk1svi_k$();
    while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
      var element = _iterator__ex2g4s.next_20eer_k$();
      if (this$0.pathOf_1.has(element) != true) {
        this$0.pathOf_1.set(element, $path);
      }
    }
    var tmp;
    if ($isWhole) {
      return Unit_instance;
    }
    var this_0 = listOf_0([to(0.0, 0.0), to(1.0, 0.0), to(0.0, 1.0)]);
    var destination = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(this_0, 10));
    var _iterator__ex2g4s_0 = this_0.iterator_jk1svi_k$();
    while (_iterator__ex2g4s_0.hasNext_bitz1p_k$()) {
      var item = _iterator__ex2g4s_0.next_20eer_k$();
      var a = item.component1_7eebsc_k$();
      var b = item.component2_7eebsb_k$();
      var tmp$ret$8 = pass.onBitmap_k3t7w2_k$(new Box(a, b, a, b));
      destination.add_utx5q5_k$(tmp$ret$8);
    }
    var origin = destination.get_c1px32_k$(0);
    var across = destination.get_c1px32_k$(1);
    var down = destination.get_c1px32_k$(2);
    var tmp0 = this$0.nodes_1;
    var tmp2 = $path;
    var tmp_0 = to('path', $path);
    var tmp$ret$12 = [x, y, $own.width_1, $own.height_1];
    var tmp_1 = to('local', tmp$ret$12);
    var tmp$ret$15 = [across.left_1 - origin.left_1, across.top_1 - origin.top_1, down.left_1 - origin.left_1, down.top_1 - origin.top_1, origin.left_1, origin.top_1];
    var tmp_2 = to('t', tmp$ret$15);
    var tmp0_0 = drop(pass.notes_1, notes);
    var tmp$ret$18;
    $l$block_0: {
      var tmp_3;
      if (isInterface(tmp0_0, Collection)) {
        tmp_3 = tmp0_0.isEmpty_y1axqb_k$();
      } else {
        tmp_3 = false;
      }
      if (tmp_3) {
        tmp$ret$18 = false;
        break $l$block_0;
      }
      var _iterator__ex2g4s_1 = tmp0_0.iterator_jk1svi_k$();
      while (_iterator__ex2g4s_1.hasNext_bitz1p_k$()) {
        var element_0 = _iterator__ex2g4s_1.next_20eer_k$();
        if (endsWith(element_0, 'is cut')) {
          tmp$ret$18 = true;
          break $l$block_0;
        }
      }
      tmp$ret$18 = false;
    }
    var tmp_4 = to('isCut', tmp$ret$18);
    var tmp0_1 = drop(pass.cuts_1, cuts);
    var tmp$ret$20;
    $l$block_2: {
      var tmp_5;
      if (isInterface(tmp0_1, Collection)) {
        tmp_5 = tmp0_1.isEmpty_y1axqb_k$();
      } else {
        tmp_5 = false;
      }
      if (tmp_5) {
        tmp$ret$20 = false;
        break $l$block_2;
      }
      var _iterator__ex2g4s_2 = tmp0_1.iterator_jk1svi_k$();
      while (_iterator__ex2g4s_2.hasNext_bitz1p_k$()) {
        var element_1 = _iterator__ex2g4s_2.next_20eer_k$();
        if (contains_2(element_1.fault_1, 'broken')) {
          tmp$ret$20 = true;
          break $l$block_2;
        }
      }
      tmp$ret$20 = false;
    }
    var tmp_6 = to('isSplit', tmp$ret$20);
    var value = to(pass, json([tmp_0, tmp_1, tmp_2, tmp_4, tmp_6, to('isCutAt', Watch$around$lambda$lambda$lambda(pass, $room, $this_wrapped, x, y))]));
    tmp0.put_4fpzoq_k$(tmp2, value);
    return Unit_instance;
  };
}
function Watch$around$lambda($isWhole, this$0, $path) {
  return ($this$wrapped, room) => {
    var own = $this$wrapped.measure_luen6c_k$(room);
    var tmp;
    if ($isWhole && !room.isIntrinsic_1) {
      var tmp0 = this$0.squeezed_1;
      var key = $path;
      var value = tmp0.get_wei43m_k$(key);
      var tmp_0;
      if (value == null) {
        var answer = own.squeezed_1 > 0;
        tmp0.put_4fpzoq_k$(key, answer);
        tmp_0 = answer;
      } else {
        tmp_0 = value;
      }
      tmp = Unit_instance;
    }
    return new Measured(own.width_1, own.height_1, own.baseline_1, own.squeezed_1, Watch$around$lambda$lambda(own, this$0, $path, $isWhole, room, $this$wrapped));
  };
}
function plain(box) {
  _init_properties_Main_kt__xi25uv();
  return [box.left_1, box.top_1, get_width(box), get_height(box)];
}
function plain_0(font) {
  _init_properties_Main_kt__xi25uv();
  return json([to('size', font.size_1), to('weight', font.weight_1), to('face', font.face_1.name_1), to('isCondensed', font.isCondensed_1), to('italic', font.isItalic_1), to('tnum', font.hasMonospacedDigits_1), to('tracking', font.tracking_1), to('design', font.designSize_1)]);
}
function plain_1(fill) {
  _init_properties_Main_kt__xi25uv();
  var tmp;
  if (fill instanceof Solid) {
    var tmp$ret$0 = [fill.color_1];
    tmp = json([to('colors', tmp$ret$0)]);
  } else {
    if (fill instanceof Linear) {
      var tmp$ret$3 = [fill.fromX_1, fill.fromY_1, fill.toX_1, fill.toY_1];
      var tmp_0 = to('linear', tmp$ret$3);
      var this_0 = fill.colors_1;
      var tmp$ret$6 = copyToArray(this_0);
      var tmp_1 = to('colors', tmp$ret$6);
      var this_1 = fill.places_1;
      var tmp$ret$7 = copyToArray(this_1);
      tmp = json([tmp_0, tmp_1, to('places', tmp$ret$7)]);
    } else {
      if (fill instanceof Radial) {
        var tmp$ret$8 = [fill.x_1, fill.y_1, fill.radius_1];
        var tmp_2 = to('radial', tmp$ret$8);
        var this_2 = fill.colors_1;
        var tmp$ret$11 = copyToArray(this_2);
        var tmp_3 = to('colors', tmp$ret$11);
        var this_3 = fill.places_1;
        var tmp$ret$12 = copyToArray(this_3);
        tmp = json([tmp_2, tmp_3, to('places', tmp$ret$12)]);
      } else {
        if (fill instanceof Sweep) {
          var tmp$ret$13 = [fill.x_1, fill.y_1];
          var tmp_4 = to('sweep', tmp$ret$13);
          var this_4 = fill.colors_1;
          var tmp$ret$16 = copyToArray(this_4);
          var tmp_5 = to('colors', tmp$ret$16);
          var this_5 = fill.places_1;
          var tmp$ret$17 = copyToArray(this_5);
          tmp = json([tmp_4, tmp_5, to('places', tmp$ret$17)]);
        } else {
          if (fill instanceof Mesh) {
            var tmp_6 = to('mesh', plain(fill.box_1));
            var tmp_7 = to('columns', fill.columns_1);
            var this_6 = fill.colors_1;
            var tmp$ret$18 = copyToArray(this_6);
            tmp = json([tmp_6, tmp_7, to('colors', tmp$ret$18)]);
          } else {
            noWhenBranchMatchedException();
          }
        }
      }
    }
  }
  return tmp;
}
function plain_2(outline) {
  _init_properties_Main_kt__xi25uv();
  var tmp;
  if (outline instanceof Rounded) {
    var tmp_0 = to('box', plain(outline.bounds_1));
    var tmp_1 = to('radius', outline.radius_1);
    var tmp1_safe_receiver = outline.corners_1;
    var tmp_2;
    if (tmp1_safe_receiver == null) {
      tmp_2 = null;
    } else {
      tmp_2 = copyToArray(tmp1_safe_receiver);
    }
    var tmp2_elvis_lhs = tmp_2;
    tmp = json([tmp_0, tmp_1, to('corners', tmp2_elvis_lhs == null ? undefined : tmp2_elvis_lhs)]);
  } else {
    if (outline instanceof Oval) {
      tmp = json([to('box', plain(outline.bounds_1)), to('isOval', true)]);
    } else {
      if (outline instanceof Drawn) {
        var tmp_3 = to('box', plain(outline.bounds_1));
        var this_0 = outline.segments_1;
        var destination = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(this_0, 10));
        var _iterator__ex2g4s = this_0.iterator_jk1svi_k$();
        while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
          var item = _iterator__ex2g4s.next_20eer_k$();
          var tmp_4;
          if (item instanceof Move) {
            tmp_4 = ['M', item.x_1, item.y_1];
          } else {
            if (item instanceof Line) {
              tmp_4 = ['L', item.x_1, item.y_1];
            } else {
              if (item instanceof Quad) {
                tmp_4 = ['Q', item.x1__1, item.y1__1, item.x_1, item.y_1];
              } else {
                if (item instanceof Cubic) {
                  tmp_4 = ['C', item.x1__1, item.y1__1, item.x2__1, item.y2__1, item.x_1, item.y_1];
                } else {
                  if (item instanceof Arc) {
                    tmp_4 = ['A', item.x_1, item.y_1, item.radiusX_1, item.radiusY_1, item.start_1, item.sweep_1];
                  } else {
                    if (equals(item, Close_instance)) {
                      tmp_4 = ['Z'];
                    } else {
                      noWhenBranchMatchedException();
                    }
                  }
                }
              }
            }
          }
          var tmp$ret$3 = tmp_4;
          destination.add_utx5q5_k$(tmp$ret$3);
        }
        var tmp$ret$22 = copyToArray(destination);
        tmp = json([tmp_3, to('steps', tmp$ret$22)]);
      } else {
        noWhenBranchMatchedException();
      }
    }
  }
  return tmp;
}
function plain_3(_this__u8e3s4, op) {
  _init_properties_Main_kt__xi25uv();
  var tmp;
  if (op instanceof Shape) {
    var tmp_0 = to('outline', plain_2(op.outline_1));
    var tmp_1 = to('fill', plain_1(op.fill_1));
    var tmp1_safe_receiver = op.stroke_1;
    var tmp_2;
    if (tmp1_safe_receiver == null) {
      tmp_2 = null;
    } else {
      var tmp_3 = to('width', tmp1_safe_receiver.width_1);
      var tmp$ret$2 = tmp1_safe_receiver.cap_1.name_1.toLowerCase();
      var tmp_4 = to('cap', tmp$ret$2);
      var this_0 = tmp1_safe_receiver.dash_1;
      var tmp$ret$4 = copyToArray(this_0);
      var tmp_5 = to('dash', tmp$ret$4);
      var tmp0_safe_receiver = tmp1_safe_receiver.trim_1;
      var tmp_6;
      if (tmp0_safe_receiver == null) {
        tmp_6 = null;
      } else {
        tmp_6 = [tmp0_safe_receiver.from_1, tmp0_safe_receiver.to_1];
      }
      tmp_2 = json([tmp_3, tmp_4, tmp_5, to('trim', tmp_6)]);
    }
    tmp = json([tmp_0, tmp_1, to('stroke', tmp_2)]);
  } else {
    if (op instanceof Text) {
      tmp = json([to('text', op.text_1), to('x', op.x_1), to('y', op.baseline_1), to('font', plain_0(op.font_1)), to('fill', plain_1(op.fill_1)), to('isStruck', op.isStruck_1), to('isUnderlined', op.isUnderlined_1)]);
    } else {
      if (op instanceof Icon) {
        var tmp0_elvis_lhs = op.name_1;
        var tmp$ret$10 = tmp0_elvis_lhs == null ? '' : tmp0_elvis_lhs;
        tmp = json([to('icon', tmp$ret$10), to('box', plain(op.box_1)), to('fill', plain_1(op.fill_1)), to('isBold', op.isBold_1)]);
      } else {
        if (op instanceof Image) {
          var message = 'the checker loads no picture';
          throw IllegalStateException.new_kotlin_IllegalStateException_w47ei6_k$(toString_1(message));
        } else {
          if (op instanceof Painting) {
            var tmp_7 = to('painting', op.ops_1);
            var tmp$ret$12 = [op.width_1, op.height_1];
            tmp = json([tmp_7, to('size', tmp$ret$12), to('box', plain(op.box_1))]);
          } else {
            if (op instanceof Layer) {
              var this_1 = json([to('parts', plain_4(_this__u8e3s4, op.parts_1))]);
              var effect = op.effect_1;
              if (effect instanceof Transform) {
                var $this$with = effect.by_1;
                this_1['transform'] = [$this$with.a_1, $this$with.b_1, $this$with.c_1, $this$with.d_1, $this$with.dx_1, $this$with.dy_1];
              } else {
                if (effect instanceof Clip) {
                  this_1['clip'] = plain_2(effect.outline_1);
                } else {
                  if (effect instanceof Fade) {
                    this_1['fade'] = effect.alpha_1;
                  } else {
                    if (effect instanceof Shadow) {
                      this_1['shadow'] = [effect.color_1, effect.radius_1, effect.x_1, effect.y_1];
                    } else {
                      if (effect instanceof Blur) {
                        this_1['blur'] = effect.radius_1;
                      } else {
                        noWhenBranchMatchedException();
                      }
                    }
                  }
                }
              }
              tmp = this_1;
            } else {
              noWhenBranchMatchedException();
            }
          }
        }
      }
    }
  }
  var this_2 = tmp;
  this_2['path'] = _this__u8e3s4.pathOf_1.get(op);
  return this_2;
}
function plain_4(_this__u8e3s4, ops) {
  _init_properties_Main_kt__xi25uv();
  var destination = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(ops, 10));
  var _iterator__ex2g4s = ops.iterator_jk1svi_k$();
  while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
    var item = _iterator__ex2g4s.next_20eer_k$();
    var tmp$ret$2 = plain_3(_this__u8e3s4, item);
    destination.add_utx5q5_k$(tmp$ret$2);
  }
  return copyToArray(destination);
}
function element(value) {
  _init_properties_Main_kt__xi25uv();
  var tmp;
  if (value == null) {
    tmp = JsonNull_getInstance();
  } else {
    if (!(value == null) ? typeof value === 'string' : false) {
      tmp = JsonPrimitive_0(value);
    } else {
      if (!(value == null) ? typeof value === 'boolean' : false) {
        tmp = JsonPrimitive_1(value);
      } else {
        if (isNumber(value)) {
          tmp = JsonPrimitive_2(value);
        } else {
          if (!(value == null) ? isArray(value) : false) {
            var destination = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(value.length);
            var inductionVariable = 0;
            var last = value.length;
            while (inductionVariable < last) {
              var item = value[inductionVariable];
              inductionVariable = inductionVariable + 1 | 0;
              var tmp$ret$6 = element(item);
              destination.add_utx5q5_k$(tmp$ret$6);
            }
            tmp = new JsonArray(destination);
          } else {
            var this_0 = Object.keys(value);
            var result = LinkedHashMap.new_kotlin_collections_LinkedHashMap_31p40q_k$(coerceAtLeast(mapCapacity(this_0.length), 16));
            var inductionVariable_0 = 0;
            var last_0 = this_0.length;
            while (inductionVariable_0 < last_0) {
              var element_0 = this_0[inductionVariable_0];
              inductionVariable_0 = inductionVariable_0 + 1 | 0;
              var tmp$ret$10 = element(value[element_0]);
              result.put_4fpzoq_k$(element_0, tmp$ret$10);
            }
            tmp = new JsonObject(result);
          }
        }
      }
    }
  }
  return tmp;
}
function named(path) {
  _init_properties_Main_kt__xi25uv();
  var accumulator = '0';
  var _iterator__ex2g4s = path.iterator_jk1svi_k$();
  while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
    var element = _iterator__ex2g4s.next_20eer_k$();
    accumulator = accumulator + '.' + element;
  }
  return accumulator;
}
function described(picture, mode, watch, clipped) {
  _init_properties_Main_kt__xi25uv();
  watch.nodes_1.clear_j9egeb_k$();
  var asked = picture.drawn_qnxuau_k$(mode);
  var tmp;
  var tmp0_safe_receiver = asked.list_1;
  if ((tmp0_safe_receiver == null ? null : tmp0_safe_receiver.isHidden_1) === true) {
    tmp = clipped().drawn_qnxuau_k$(mode);
  } else {
    tmp = asked;
  }
  var pass = tmp;
  var tmp1_safe_receiver = pass.list_1;
  var tmp0_elvis_lhs = tmp1_safe_receiver == null ? null : tmp1_safe_receiver.rows_1;
  var this_0 = tmp0_elvis_lhs == null ? emptyList() : tmp0_elvis_lhs;
  var destination = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(this_0, 10));
  var _iterator__ex2g4s = this_0.iterator_jk1svi_k$();
  while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
    var item = _iterator__ex2g4s.next_20eer_k$();
    var tmp$ret$3 = item.pass_1;
    destination.add_utx5q5_k$(tmp$ret$3);
  }
  var rows = destination;
  var this_1 = described$shown(watch, pass);
  var tmp0_safe_receiver_0 = pass.list_1;
  var tmp_0;
  if (tmp0_safe_receiver_0 == null) {
    tmp_0 = null;
  } else {
    var top = tmp0_safe_receiver_0.box_1.top_1 + tmp0_safe_receiver_0.top_1;
    var tmp_1 = to('box', plain(tmp0_safe_receiver_0.box_1));
    var tmp_2 = to('clip', plain(tmp0_safe_receiver_0.clip_1.bounds_1));
    var tmp_3 = to('clipRadius', tmp0_safe_receiver_0.clip_1.radius_1);
    var destination_0 = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(rows, 10));
    var _iterator__ex2g4s_0 = rows.iterator_jk1svi_k$();
    while (_iterator__ex2g4s_0.hasNext_bitz1p_k$()) {
      var item_0 = _iterator__ex2g4s_0.next_20eer_k$();
      var this_2 = described$shown(watch, item_0);
      this_2['top'] = top;
      top = top + (get_height(item_0.bounds_1) + tmp0_safe_receiver_0.spacing_1);
      destination_0.add_utx5q5_k$(this_2);
    }
    var tmp$ret$15 = copyToArray(destination_0);
    tmp_0 = json([tmp_1, tmp_2, tmp_3, to('rows', tmp$ret$15)]);
  }
  this_1['list'] = tmp_0;
  var tmp0 = watch.nodes_1.get_values_ksazhn_k$();
  var destination_1 = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
  var _iterator__ex2g4s_1 = tmp0.iterator_jk1svi_k$();
  while (_iterator__ex2g4s_1.hasNext_bitz1p_k$()) {
    var element = _iterator__ex2g4s_1.next_20eer_k$();
    var of = element.component1_7eebsc_k$();
    if (of === pass || rows.contains_aljjnj_k$(of)) {
      destination_1.add_utx5q5_k$(element);
    }
  }
  var destination_2 = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(destination_1, 10));
  var _iterator__ex2g4s_2 = destination_1.iterator_jk1svi_k$();
  while (_iterator__ex2g4s_2.hasNext_bitz1p_k$()) {
    var item_1 = _iterator__ex2g4s_2.next_20eer_k$();
    var of_0 = item_1.component1_7eebsc_k$();
    var node = item_1.component2_7eebsb_k$();
    if (!(of_0 === pass)) {
      node['row'] = rows.indexOf_si1fv9_k$(of_0);
    }
    destination_2.add_utx5q5_k$(node);
  }
  this_1['nodes'] = copyToArray(destination_2);
  var this_3 = watch.squeezed_1;
  var result = LinkedHashMap.new_kotlin_collections_LinkedHashMap_ga0any_k$();
  var _iterator__ex2g4s_3 = this_3.get_entries_p20ztl_k$().iterator_jk1svi_k$();
  while (_iterator__ex2g4s_3.hasNext_bitz1p_k$()) {
    var entry = _iterator__ex2g4s_3.next_20eer_k$();
    if (entry.get_value_j01efc_k$()) {
      result.put_4fpzoq_k$(entry.get_key_18j28a_k$(), entry.get_value_j01efc_k$());
    }
  }
  var tight = result.get_keys_wop4xp_k$();
  var destination_3 = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
  var _iterator__ex2g4s_4 = tight.iterator_jk1svi_k$();
  while (_iterator__ex2g4s_4.hasNext_bitz1p_k$()) {
    var element_0 = _iterator__ex2g4s_4.next_20eer_k$();
    var tmp$ret$33;
    $l$block_0: {
      var tmp_4;
      if (isInterface(tight, Collection)) {
        tmp_4 = tight.isEmpty_y1axqb_k$();
      } else {
        tmp_4 = false;
      }
      if (tmp_4) {
        tmp$ret$33 = true;
        break $l$block_0;
      }
      var _iterator__ex2g4s_5 = tight.iterator_jk1svi_k$();
      while (_iterator__ex2g4s_5.hasNext_bitz1p_k$()) {
        var element_1 = _iterator__ex2g4s_5.next_20eer_k$();
        if (startsWith(element_1, element_0 + '.')) {
          tmp$ret$33 = false;
          break $l$block_0;
        }
      }
      tmp$ret$33 = true;
    }
    if (tmp$ret$33) {
      destination_3.add_utx5q5_k$(element_0);
    }
  }
  this_1['squeezed'] = copyToArray(destination_3);
  var this_4 = pass.repairs_1;
  var destination_4 = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(this_4, 10));
  var _iterator__ex2g4s_6 = this_4.iterator_jk1svi_k$();
  while (_iterator__ex2g4s_6.hasNext_bitz1p_k$()) {
    var item_2 = _iterator__ex2g4s_6.next_20eer_k$();
    var tmp$ret$38 = json([to('path', watch.pathOf_1.get(item_2)), to('was', item_2.was_1), to('now', item_2.now_1), to('ground', item_2.ground_1), to('control', item_2.control_1), to('isFill', !(item_2.control_1 == null))]);
    destination_4.add_utx5q5_k$(tmp$ret$38);
  }
  this_1['repairs'] = copyToArray(destination_4);
  var this_5 = pass.notes_1;
  this_1['notes'] = copyToArray(this_5);
  var this_6 = asked.cuts_1;
  var destination_5 = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(this_6, 10));
  var _iterator__ex2g4s_7 = this_6.iterator_jk1svi_k$();
  while (_iterator__ex2g4s_7.hasNext_bitz1p_k$()) {
    var item_3 = _iterator__ex2g4s_7.next_20eer_k$();
    var tmp$ret$43 = json([to('fault', item_3.fault_1), to('text', item_3.text_1)]);
    destination_5.add_utx5q5_k$(tmp$ret$43);
  }
  this_1['cuts'] = copyToArray(destination_5);
  if (pass === asked) {
    this_1['inDark'] = described$lambda(picture, watch, clipped);
  }
  return this_1;
}
function layOutAsTheApp$lambda($phone) {
  return (text, font) => {
    var tmp0 = get_shaped();
    var key = new Triple(text, font, $phone.wider);
    var value = tmp0.get_wei43m_k$(key);
    var tmp;
    if (value == null) {
      var it = $phone.extent(plain_0(font));
      var answer = new ShapedText($phone.advances(text, plain_0(font)), $phone.breaks(text), it[0], it[1]);
      tmp0.put_4fpzoq_k$(key, answer);
      tmp = answer;
    } else {
      tmp = value;
    }
    return tmp;
  };
}
function layOutAsTheApp$lambda_0(it) {
  _init_properties_Main_kt__xi25uv();
  return null;
}
function layOutAsTheApp$lambda_1($watch) {
  return (path, isWhole, view) => $watch.around_1j1ffr_k$(view, named(path), isWhole);
}
function layOutAsTheApp$lambda_2($request, $services, $growth) {
  return () => new Picture($request.copy$default_xgwfq1_k$(VOID, VOID, VOID, VOID, VOID, VOID, VOID, VOID, ListStyle_Clipped_getInstance()), $services, $growth);
}
function described$shown($watch, of) {
  var tmp = to('ops', plain_4($watch, of.ops_1));
  var this_0 = of.get_openTaps_uvpug3_k$();
  var destination = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(this_0, 10));
  var _iterator__ex2g4s = this_0.iterator_jk1svi_k$();
  while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
    var item = _iterator__ex2g4s.next_20eer_k$();
    var tmp$ret$2 = json([to('path', named(item.path_1)), to('box', plain(item.box_1)), to('label', item.label_1), to('isOff', equals(item.target_1, Unavailable_instance))]);
    destination.add_utx5q5_k$(tmp$ret$2);
  }
  var tmp$ret$3 = copyToArray(destination);
  var tmp_0 = to('taps', tmp$ret$3);
  var this_1 = of.said_1;
  var destination_0 = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(this_1, 10));
  var _iterator__ex2g4s_0 = this_1.iterator_jk1svi_k$();
  while (_iterator__ex2g4s_0.hasNext_bitz1p_k$()) {
    var item_0 = _iterator__ex2g4s_0.next_20eer_k$();
    var tmp$ret$6 = json([to('box', plain(item_0.box_1)), to('text', item_0.words_1), to('isLabel', !item_0.isText_1)]);
    destination_0.add_utx5q5_k$(tmp$ret$6);
  }
  var tmp$ret$7 = copyToArray(destination_0);
  return json([tmp, tmp_0, to('spoken', tmp$ret$7)]);
}
function described$lambda($picture, $watch, $clipped) {
  return () => described($picture, Scheme_Dark_getInstance(), $watch, $clipped);
}
var properties_initialized_Main_kt_gqj46d;
function _init_properties_Main_kt__xi25uv() {
  if (!properties_initialized_Main_kt_gqj46d) {
    properties_initialized_Main_kt_gqj46d = true;
    shaped = HashMap.new_kotlin_collections_HashMap_2a5kxx_k$();
  }
}
function firstStrongIsRightToLeft(text) {
  return null;
}
var Notice_instance;
function Notice_getInstance() {
  return Notice_instance;
}
var Page_instance;
function Page_getInstance() {
  return Page_instance;
}
var Unavailable_instance;
function Unavailable_getInstance() {
  return Unavailable_instance;
}
var static_init_called_1;
function static_init_1() {
  if (static_init_called_1)
    return Unit_instance;
  static_init_called_1 = true;
  TapRole_Button_instance = new TapRole('Button', 0);
  TapRole_Checkbox_instance = new TapRole('Checkbox', 1);
  TapRole_Switch_instance = new TapRole('Switch', 2);
  TapRole_RadioButton_instance = new TapRole('RadioButton', 3);
}
var TapRole_Button_instance;
var TapRole_Checkbox_instance;
var TapRole_Switch_instance;
var TapRole_RadioButton_instance;
function values_0() {
  static_init_1();
  return [TapRole_Button_getInstance(), TapRole_Checkbox_getInstance(), TapRole_Switch_getInstance(), TapRole_RadioButton_getInstance()];
}
function get_entries_0() {
  static_init_1();
  if ($ENTRIES_0 == null)
    $ENTRIES_0 = enumEntries(values_0());
  return $ENTRIES_0;
}
var $ENTRIES_0;
var static_init_called_2;
function static_init_2() {
  if (static_init_called_2)
    return Unit_instance;
  static_init_called_2 = true;
  Face_Default_instance = new Face('Default', 0);
  Face_Serif_instance = new Face('Serif', 1);
  Face_Monospaced_instance = new Face('Monospaced', 2);
}
var Face_Default_instance;
var Face_Serif_instance;
var Face_Monospaced_instance;
var static_init_called_3;
function static_init_3() {
  if (static_init_called_3)
    return Unit_instance;
  static_init_called_3 = true;
  Align_Left_instance = new Align('Left', 0);
  Align_Center_instance = new Align('Center', 1);
  Align_Right_instance = new Align('Right', 2);
}
var Align_Left_instance;
var Align_Center_instance;
var Align_Right_instance;
function values_1() {
  static_init_3();
  return [Align_Left_getInstance(), Align_Center_getInstance(), Align_Right_getInstance()];
}
function get_entries_1() {
  static_init_3();
  if ($ENTRIES_1 == null)
    $ENTRIES_1 = enumEntries(values_1());
  return $ENTRIES_1;
}
var $ENTRIES_1;
function Face_Default_getInstance() {
  static_init_2();
  return Face_Default_instance;
}
function Face_Serif_getInstance() {
  static_init_2();
  return Face_Serif_instance;
}
function Face_Monospaced_getInstance() {
  static_init_2();
  return Face_Monospaced_instance;
}
function Align_Left_getInstance() {
  static_init_3();
  return Align_Left_instance;
}
function Align_Center_getInstance() {
  static_init_3();
  return Align_Center_instance;
}
function Align_Right_getInstance() {
  static_init_3();
  return Align_Right_instance;
}
var static_init_called_4;
function static_init_4() {
  if (static_init_called_4)
    return Unit_instance;
  static_init_called_4 = true;
  Room_None_instance = new Room('None', 0);
  Room_StripIfInTheWay_instance = new Room('StripIfInTheWay', 1);
  Room_Strip_instance = new Room('Strip', 2);
  Room_SmallerPicture_instance = new Room('SmallerPicture', 3);
}
var Room_None_instance;
var Room_StripIfInTheWay_instance;
var Room_Strip_instance;
var Room_SmallerPicture_instance;
function Room_Strip_getInstance() {
  static_init_4();
  return Room_Strip_instance;
}
function Room_SmallerPicture_getInstance() {
  static_init_4();
  return Room_SmallerPicture_instance;
}
var static_init_called_5;
function static_init_5() {
  if (static_init_called_5)
    return Unit_instance;
  static_init_called_5 = true;
  ListStyle_Scrolling_instance = new ListStyle('Scrolling', 0);
  ListStyle_Clipped_instance = new ListStyle('Clipped', 1);
}
var ListStyle_Scrolling_instance;
var ListStyle_Clipped_instance;
function TapRole_Button_getInstance() {
  static_init_1();
  return TapRole_Button_instance;
}
function TapRole_Checkbox_getInstance() {
  static_init_1();
  return TapRole_Checkbox_instance;
}
function TapRole_Switch_getInstance() {
  static_init_1();
  return TapRole_Switch_instance;
}
function TapRole_RadioButton_getInstance() {
  static_init_1();
  return TapRole_RadioButton_instance;
}
function ListStyle_Scrolling_getInstance() {
  static_init_5();
  return ListStyle_Scrolling_instance;
}
function ListStyle_Clipped_getInstance() {
  static_init_5();
  return ListStyle_Clipped_instance;
}
function painting(_this__u8e3s4, props) {
  return new View(_this__u8e3s4.budget_1, painting$lambda(props));
}
function canvas(_this__u8e3s4, props, inside) {
  return new View(_this__u8e3s4.budget_1, canvas$lambda(props, inside, _this__u8e3s4));
}
function painting$lambda$lambda($room, $props) {
  return (pass, left, top) => {
    var box = boxAt(left, top, $room.minWidth_1, $room.minHeight_1);
    var tmp0_safe_receiver = get_array($props.get_wei43m_k$('size'));
    var tmp;
    if (tmp0_safe_receiver == null) {
      tmp = null;
    } else {
      var destination = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
      var _iterator__ex2g4s = tmp0_safe_receiver.iterator_jk1svi_k$();
      while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
        var element = _iterator__ex2g4s.next_20eer_k$();
        var tmp0_safe_receiver_0 = get_length(element);
        var tmp_0;
        if (tmp0_safe_receiver_0 == null) {
          tmp_0 = null;
        } else {
          var tmp_1;
          if (tmp0_safe_receiver_0 >= 1) {
            tmp_1 = tmp0_safe_receiver_0;
          } else {
            tmp_1 = null;
          }
          tmp_0 = tmp_1;
        }
        var tmp0_safe_receiver_1 = tmp_0;
        if (tmp0_safe_receiver_1 == null)
          null;
        else {
          destination.add_utx5q5_k$(tmp0_safe_receiver_1);
        }
      }
      tmp = destination;
    }
    var tmp1_safe_receiver = tmp;
    var tmp_2;
    if (tmp1_safe_receiver == null) {
      tmp_2 = null;
    } else {
      var tmp_3;
      if (tmp1_safe_receiver.get_size_woubt6_k$() === 2) {
        tmp_3 = tmp1_safe_receiver;
      } else {
        tmp_3 = null;
      }
      tmp_2 = tmp_3;
    }
    var tmp2_elvis_lhs = tmp_2;
    var tmp_4;
    if (tmp2_elvis_lhs == null) {
      return Unit_instance;
    } else {
      tmp_4 = tmp2_elvis_lhs;
    }
    var _destruct__k2r9zo = tmp_4;
    var width = _destruct__k2r9zo.get_c1px32_k$(0);
    var height = _destruct__k2r9zo.get_c1px32_k$(1);
    var tmp_5;
    if (get_isEmpty(box)) {
      pass.judgeRoom_qpk27s_k$('a Painting', box);
      tmp_5 = Unit_instance;
    } else {
      var tmp0_elvis_lhs = get_string($props.get_wei43m_k$('ops'));
      var tmp$ret$13 = tmp0_elvis_lhs == null ? '' : tmp0_elvis_lhs;
      pass.painting_ibim6c_k$(new Painting(tmp$ret$13, width, height, box));
      tmp_5 = Unit_instance;
    }
    return Unit_instance;
  };
}
function painting$lambda($props) {
  return (room) => new Measured(room.minWidth_1, room.minHeight_1, VOID, VOID, painting$lambda$lambda(room, $props));
}
function canvas$lambda$lambda$draw$moved$lambda($op, $depth, $opsLeft, $least, $box, $wide, $tall, $pass, $byX, $byY, $inside, $this_canvas) {
  return () => {
    invoke$draw($opsLeft, $least, $box, $wide, $tall, $pass, $byX, $byY, $inside, $this_canvas, last($op), $depth + 1 | 0);
    return Unit_instance;
  };
}
function invoke$draw$number(op, at) {
  return get_length(getOrNull_1(op, at));
}
function invoke$draw$place(wide, tall, op, box, byX, byY) {
  var tmp0_elvis_lhs = invoke$draw$number(op, 1);
  var tmp = invoke$x(box, byX, tmp0_elvis_lhs == null ? 0.0 : tmp0_elvis_lhs);
  var tmp1_elvis_lhs = invoke$draw$number(op, 2);
  var tmp_0 = invoke$y(box, byY, tmp1_elvis_lhs == null ? 0.0 : tmp1_elvis_lhs);
  var tmp2_safe_receiver = invoke$draw$number(op, 3);
  var tmp_1;
  if (tmp2_safe_receiver == null) {
    tmp_1 = null;
  } else {
    var tmp3_elvis_lhs = invoke$draw$number(op, 1);
    tmp_1 = tmp2_safe_receiver + (tmp3_elvis_lhs == null ? 0.0 : tmp3_elvis_lhs);
  }
  var tmp4_elvis_lhs = tmp_1;
  var tmp_2 = invoke$x(box, byX, tmp4_elvis_lhs == null ? wide : tmp4_elvis_lhs);
  var tmp5_safe_receiver = invoke$draw$number(op, 4);
  var tmp_3;
  if (tmp5_safe_receiver == null) {
    tmp_3 = null;
  } else {
    var tmp6_elvis_lhs = invoke$draw$number(op, 2);
    tmp_3 = tmp5_safe_receiver + (tmp6_elvis_lhs == null ? 0.0 : tmp6_elvis_lhs);
  }
  var tmp7_elvis_lhs = tmp_3;
  return new Box(tmp, tmp_0, tmp_2, invoke$y(box, byY, tmp7_elvis_lhs == null ? tall : tmp7_elvis_lhs));
}
function invoke$draw$moved(box, $pass, op, byX, byY, $depth, opsLeft, least, wide, tall, $inside, $this_canvas, by, pivot) {
  var tmp = Companion_instance_18;
  var tmp0_safe_receiver = invoke$draw$number(op, pivot);
  var tmp_0;
  if (tmp0_safe_receiver == null) {
    tmp_0 = null;
  } else {
    tmp_0 = invoke$x(box, byX, tmp0_safe_receiver);
  }
  var tmp1_elvis_lhs = tmp_0;
  var tmp_1 = tmp1_elvis_lhs == null ? get_centerX(box) : tmp1_elvis_lhs;
  var tmp2_safe_receiver = invoke$draw$number(op, pivot + 1 | 0);
  var tmp_2;
  if (tmp2_safe_receiver == null) {
    tmp_2 = null;
  } else {
    tmp_2 = invoke$y(box, byY, tmp2_safe_receiver);
  }
  var tmp3_elvis_lhs = tmp_2;
  var it = tmp.moved_51y92r_k$(tmp_1, tmp3_elvis_lhs == null ? get_centerY(box) : tmp3_elvis_lhs);
  var tmp_3 = it.times_v5a0fh_k$(by).times_v5a0fh_k$(it.get_inverse_xofmfb_k$());
  $pass.transformed_21mzru_k$(tmp_3, canvas$lambda$lambda$draw$moved$lambda(op, $depth, opsLeft, least, box, wide, tall, $pass, byX, byY, $inside, $this_canvas));
  return Unit_instance;
}
function canvas$lambda$lambda$draw$lambda($op, $depth, $opsLeft, $least, $box, $wide, $tall, $pass, $byX, $byY, $inside, $this_canvas) {
  return () => {
    invoke$draw($opsLeft, $least, $box, $wide, $tall, $pass, $byX, $byY, $inside, $this_canvas, last($op), $depth + 1 | 0);
    return Unit_instance;
  };
}
function canvas$lambda$lambda$draw$lambda_0($op, $depth, $opsLeft, $least, $box, $wide, $tall, $pass, $byX, $byY, $inside, $this_canvas) {
  return () => {
    invoke$draw($opsLeft, $least, $box, $wide, $tall, $pass, $byX, $byY, $inside, $this_canvas, last($op), $depth + 1 | 0);
    return Unit_instance;
  };
}
function invoke$x(box, byX, at) {
  return box.left_1 + at * byX;
}
function invoke$y(box, byY, at) {
  return box.top_1 + at * byY;
}
function invoke$path($this_canvas, byX, byY, box, steps) {
  var this_0 = pathSteps(steps);
  $this_canvas.budget_1.spend_w6o5i_k$(this_0.get_size_woubt6_k$());
  var destination = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(this_0, 10));
  var _iterator__ex2g4s = this_0.iterator_jk1svi_k$();
  while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
    var item = _iterator__ex2g4s.next_20eer_k$();
    var tmp;
    if (item instanceof Move) {
      tmp = new Move(invoke$x(box, byX, item.x_1), invoke$y(box, byY, item.y_1));
    } else {
      if (item instanceof Line) {
        tmp = new Line(invoke$x(box, byX, item.x_1), invoke$y(box, byY, item.y_1));
      } else {
        if (item instanceof Quad) {
          tmp = new Quad(invoke$x(box, byX, item.x1__1), invoke$y(box, byY, item.y1__1), invoke$x(box, byX, item.x_1), invoke$y(box, byY, item.y_1));
        } else {
          if (item instanceof Cubic) {
            tmp = new Cubic(invoke$x(box, byX, item.x1__1), invoke$y(box, byY, item.y1__1), invoke$x(box, byX, item.x2__1), invoke$y(box, byY, item.y2__1), invoke$x(box, byX, item.x_1), invoke$y(box, byY, item.y_1));
          } else {
            if (item instanceof Arc) {
              tmp = item.copy$default_k8m9ra_k$(invoke$x(box, byX, item.x_1), invoke$y(box, byY, item.y_1), item.radiusX_1 * byX, item.radiusY_1 * byY);
            } else {
              if (equals(item, Close_instance)) {
                tmp = item;
              } else {
                noWhenBranchMatchedException();
              }
            }
          }
        }
      }
    }
    var tmp$ret$4 = tmp;
    destination.add_utx5q5_k$(tmp$ret$4);
  }
  return new Drawn(destination);
}
function invoke$draw(opsLeft, least, box, wide, tall, $pass, byX, byY, $inside, $this_canvas, ops, depth) {
  var tmp0_elvis_lhs = get_array(ops);
  var tmp0 = tmp0_elvis_lhs == null ? emptyList() : tmp0_elvis_lhs;
  var destination = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
  var _iterator__ex2g4s = tmp0.iterator_jk1svi_k$();
  while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
    var element = _iterator__ex2g4s.next_20eer_k$();
    if (element instanceof JsonArray) {
      destination.add_utx5q5_k$(element);
    }
  }
  var _iterator__ex2g4s_0 = destination.iterator_jk1svi_k$();
  $l$loop_1: while (_iterator__ex2g4s_0.hasNext_bitz1p_k$()) {
    var op = _iterator__ex2g4s_0.next_20eer_k$();
    var tmp;
    var _unary__edvuaz = opsLeft._v;
    opsLeft._v = _unary__edvuaz - 1 | 0;
    if (_unary__edvuaz <= 0) {
      tmp = true;
    } else {
      tmp = depth > 8;
    }
    if (tmp)
      return Unit_instance;
    var tmp_0;
    switch (get_name(op)) {
      case 'rect':

        var it = invoke$draw$place(wide, tall, op, box, byX, byY);
        var tmp0_elvis_lhs_0 = invoke$draw$number(op, 5);
        var tmp_1 = (tmp0_elvis_lhs_0 == null ? 0.0 : tmp0_elvis_lhs_0) * least;
        var tmp0_0 = get_width(it);

        var b = get_height(it);

        var a = Math.min(tmp0_0, b) / 2;
        var tmp$ret$6 = Math.max(a, 0.0);
        tmp_0 = new Rounded(it, coerceIn(tmp_1, 0.0, tmp$ret$6));
        break;
      case 'oval':
        tmp_0 = new Oval(invoke$draw$place(wide, tall, op, box, byX, byY));
        break;
      case 'circle':
        var tmp1_safe_receiver = invoke$draw$number(op, 1);
        var tmp_2;
        if (tmp1_safe_receiver == null) {
          tmp_2 = null;
        } else {
          tmp_2 = invoke$x(box, byX, tmp1_safe_receiver);
        }

        var tmp2_elvis_lhs = tmp_2;
        var tmp_3 = tmp2_elvis_lhs == null ? get_centerX(box) : tmp2_elvis_lhs;
        var tmp3_safe_receiver = invoke$draw$number(op, 2);
        var tmp_4;
        if (tmp3_safe_receiver == null) {
          tmp_4 = null;
        } else {
          tmp_4 = invoke$y(box, byY, tmp3_safe_receiver);
        }

        var tmp4_elvis_lhs = tmp_4;
        var tmp_5 = tmp4_elvis_lhs == null ? get_centerY(box) : tmp4_elvis_lhs;
        var tmp5_elvis_lhs = invoke$draw$number(op, 3);
        var tmp_6;
        if (tmp5_elvis_lhs == null) {
          tmp_6 = Math.min(wide, tall) / 2;
        } else {
          tmp_6 = tmp5_elvis_lhs;
        }


        var a_0 = tmp_6;
        var tmp$ret$12 = Math.max(a_0, 0.0);
        tmp_0 = new Oval(boxAround(tmp_3, tmp_5, tmp$ret$12 * least));
        break;
      case 'arc':

        var it_0 = invoke$draw$place(wide, tall, op, box, byX, byY);
        var tmp_7 = get_centerX(it_0);
        var tmp_8 = get_centerY(it_0);

        var a_1 = get_width(it_0) / 2;
        var tmp_9 = Math.max(a_1, 0.0);

        var a_2 = get_height(it_0) / 2;
        var tmp_10 = Math.max(a_2, 0.0);
        var tmp0_elvis_lhs_1 = invoke$draw$number(op, 5);
        var tmp_11 = (tmp0_elvis_lhs_1 == null ? 0.0 : tmp0_elvis_lhs_1) % 360;
        var tmp1_elvis_lhs = invoke$draw$number(op, 6);
        var arc = new Arc(tmp_7, tmp_8, tmp_9, tmp_10, tmp_11, coerceIn(tmp1_elvis_lhs == null ? 0.0 : tmp1_elvis_lhs, -360.0, 360.0));
        tmp_0 = new Drawn(get_bool(getOrNull_1(op, 7)) === true ? listOf_0([new Move(arc.x_1, arc.y_1), arc, Close_instance]) : listOf(arc));
        break;
      case 'path':
        tmp_0 = invoke$path($this_canvas, byX, byY, box, getOrNull_1(op, 1));
        break;
      default:
        tmp_0 = null;
        break;
    }
    var outline = tmp_0;
    switch (get_name(op)) {
      case 'translate':
        var tmp_12 = Companion_instance_18;
        var tmp7_elvis_lhs = invoke$draw$number(op, 1);
        var tmp_13 = (tmp7_elvis_lhs == null ? 0.0 : tmp7_elvis_lhs) * byX;
        var tmp8_elvis_lhs = invoke$draw$number(op, 2);
        var tmp_14 = tmp_12.moved_51y92r_k$(tmp_13, (tmp8_elvis_lhs == null ? 0.0 : tmp8_elvis_lhs) * byY);
        $pass.transformed_21mzru_k$(tmp_14, canvas$lambda$lambda$draw$lambda(op, depth, opsLeft, least, box, wide, tall, $pass, byX, byY, $inside, $this_canvas));
        break;
      case 'rotate':
        var tmp_15 = Companion_instance_18;
        var tmp9_elvis_lhs = invoke$draw$number(op, 1);
        invoke$draw$moved(box, $pass, op, byX, byY, depth, opsLeft, least, wide, tall, $inside, $this_canvas, tmp_15.rotated_a7ovan_k$((tmp9_elvis_lhs == null ? 0.0 : tmp9_elvis_lhs) % 360), 2);
        break;
      case 'scale':
        var tmp_16 = Companion_instance_18;
        var tmp10_elvis_lhs = invoke$draw$number(op, 1);
        var tmp_17 = coerceIn(tmp10_elvis_lhs == null ? 1.0 : tmp10_elvis_lhs, -100.0, 100.0);
        var tmp11_elvis_lhs = invoke$draw$number(op, 2);
        invoke$draw$moved(box, $pass, op, byX, byY, depth, opsLeft, least, wide, tall, $inside, $this_canvas, tmp_16.scaled_y2xbfq_k$(tmp_17, coerceIn(tmp11_elvis_lhs == null ? 1.0 : tmp11_elvis_lhs, -100.0, 100.0)), 3);
        break;
      case 'clip':
        var tmp_18 = invoke$path($this_canvas, byX, byY, box, getOrNull_1(op, 1));
        $pass.clipped_ycr04n_k$(tmp_18, canvas$lambda$lambda$draw$lambda_0(op, depth, opsLeft, least, box, wide, tall, $pass, byX, byY, $inside, $this_canvas));
        break;
    }
    var this_0 = takeLast(op, 3);
    var tmp_19;
    if (!(outline == null) && this_0.get_size_woubt6_k$() === 3) {
      tmp_19 = this_0;
    } else {
      tmp_19 = null;
    }
    var tmp12_elvis_lhs = tmp_19;
    var tmp_20;
    if (tmp12_elvis_lhs == null) {
      continue $l$loop_1;
    } else {
      tmp_20 = tmp12_elvis_lhs;
    }
    var _destruct__k2r9zo = tmp_20;
    var paint = _destruct__k2r9zo.get_c1px32_k$(0);
    var stroke = _destruct__k2r9zo.get_c1px32_k$(1);
    var alpha = _destruct__k2r9zo.get_c1px32_k$(2);
    var tmp13_elvis_lhs = $inside.paint_c7kytl_k$(paint);
    var tmp_21;
    if (tmp13_elvis_lhs == null) {
      continue $l$loop_1;
    } else {
      tmp_21 = tmp13_elvis_lhs;
    }
    var tmp_22 = tmp_21;
    var tmp_23 = boxAt(0.0, 0.0, wide, tall);
    var tmp14_elvis_lhs = get_unitInterval(alpha);
    var fill = $pass.fill_5juj8q_k$(tmp_22, tmp_23, tmp14_elvis_lhs == null ? 1.0 : tmp14_elvis_lhs);
    var tmp_24;
    if (fill instanceof Solid) {
      tmp_24 = fill;
    } else {
      if (fill instanceof Linear) {
        tmp_24 = fill.copy$default_b0gupx_k$(invoke$x(box, byX, fill.fromX_1), invoke$y(box, byY, fill.fromY_1), invoke$x(box, byX, fill.toX_1), invoke$y(box, byY, fill.toY_1));
      } else {
        if (fill instanceof Radial) {
          var tmp_25 = invoke$x(box, byX, fill.x_1);
          var tmp_26 = invoke$y(box, byY, fill.y_1);
          var a_3 = fill.radius_1 * least;
          var tmp$ret$22 = Math.max(a_3, 0.01);
          tmp_24 = fill.copy$default_bwog5q_k$(tmp_25, tmp_26, tmp$ret$22);
        } else {
          if (fill instanceof Sweep) {
            tmp_24 = fill.copy$default_6jwbdm_k$(invoke$x(box, byX, fill.x_1), invoke$y(box, byY, fill.y_1));
          } else {
            if (fill instanceof Mesh) {
              tmp_24 = fill.copy$default_e4bpc3_k$(box);
            } else {
              noWhenBranchMatchedException();
            }
          }
        }
      }
    }
    var placed = tmp_24;
    var tmp_27;
    if (outline == null) {
      continue $l$loop_1;
    } else {
      tmp_27 = outline;
    }
    $pass.shape_ruiwh7_k$(tmp_27, placed, Companion_instance_30.of_ml0nxs_k$(stroke));
  }
}
function canvas$lambda$lambda$lambda($props, $opsLeft, $least, $box, $wide, $tall, $pass, $byX, $byY, $inside, $this_canvas) {
  return () => {
    invoke$draw($opsLeft, $least, $box, $wide, $tall, $pass, $byX, $byY, $inside, $this_canvas, $props.get_wei43m_k$('ops'), 0);
    return Unit_instance;
  };
}
function canvas$lambda$lambda($room, $viewport, $props, $inside, $this_canvas) {
  return (pass, left, top) => {
    var whole = boxAt(left, top, $room.minWidth_1, $room.minHeight_1);
    var tmp;
    if (get_isEmpty(whole)) {
      pass.judgeRoom_qpk27s_k$('a Canvas', whole);
      return Unit_instance;
    }
    var tmp0_elvis_lhs = $viewport;
    var _destruct__k2r9zo = tmp0_elvis_lhs == null ? listOf_0([get_width(whole), get_height(whole)]) : tmp0_elvis_lhs;
    var wide = _destruct__k2r9zo.get_c1px32_k$(0);
    var tall = _destruct__k2r9zo.get_c1px32_k$(1);
    var tmp0 = get_width(whole) / wide;
    var b = get_height(whole) / tall;
    var least = Math.min(tmp0, b);
    var _destruct__k2r9zo_0 = get_string($props.get_wei43m_k$('contentScale')) === 'FillBounds' ? to(get_width(whole) / wide, get_height(whole) / tall) : to(least, least);
    var byX = _destruct__k2r9zo_0.component1_7eebsc_k$();
    var byY = _destruct__k2r9zo_0.component2_7eebsb_k$();
    var box = boxAt(get_centerX(whole) - wide * byX / 2, get_centerY(whole) - tall * byY / 2, wide * byX, tall * byY);
    var opsLeft = {_v: 400};
    var tmp_0;
    if ($inside.isRightToLeft_1 && isOn($props, 'autoMirror')) {
      var tmp_1 = Companion_instance_18.mirrored_4jhrfe_k$(get_centerX(box));
      pass.transformed_21mzru_k$(tmp_1, canvas$lambda$lambda$lambda($props, opsLeft, least, box, wide, tall, pass, byX, byY, $inside, $this_canvas));
      tmp_0 = Unit_instance;
    } else {
      invoke$draw(opsLeft, least, box, wide, tall, pass, byX, byY, $inside, $this_canvas, $props.get_wei43m_k$('ops'), 0);
      tmp_0 = Unit_instance;
    }
    return Unit_instance;
  };
}
function canvas$lambda($props, $inside, $this_canvas) {
  return (room) => {
    var tmp0_safe_receiver = get_array($props.get_wei43m_k$('viewport'));
    var tmp;
    if (tmp0_safe_receiver == null) {
      tmp = null;
    } else {
      var destination = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
      var _iterator__ex2g4s = tmp0_safe_receiver.iterator_jk1svi_k$();
      while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
        var element = _iterator__ex2g4s.next_20eer_k$();
        var tmp0_safe_receiver_0 = get_length(element);
        var tmp_0;
        if (tmp0_safe_receiver_0 == null) {
          tmp_0 = null;
        } else {
          var tmp_1;
          if (tmp0_safe_receiver_0 >= 0.01) {
            tmp_1 = tmp0_safe_receiver_0;
          } else {
            tmp_1 = null;
          }
          tmp_0 = tmp_1;
        }
        var tmp0_safe_receiver_1 = tmp_0;
        if (tmp0_safe_receiver_1 == null)
          null;
        else {
          destination.add_utx5q5_k$(tmp0_safe_receiver_1);
        }
      }
      tmp = destination;
    }
    var tmp1_safe_receiver = tmp;
    var tmp_2;
    if (tmp1_safe_receiver == null) {
      tmp_2 = null;
    } else {
      var tmp_3;
      if (tmp1_safe_receiver.get_size_woubt6_k$() === 2) {
        tmp_3 = tmp1_safe_receiver;
      } else {
        tmp_3 = null;
      }
      tmp_2 = tmp_3;
    }
    var viewport = tmp_2;
    return new Measured(room.minWidth_1, room.minHeight_1, VOID, VOID, canvas$lambda$lambda(room, viewport, $props, $inside, $this_canvas));
  };
}
function get_palette() {
  _init_properties_ChartView_kt__xnfydr();
  return palette;
}
var palette;
function _get_tone__debuvt($this) {
  return first($this.paint_1.get_colors_c05661_k$());
}
function draw($this, pass, box) {
  var tmp;
  if ($this.chart_1.showsYAxis_1) {
    var this_0 = ticks($this.ySpan_1, 3);
    var destination = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(this_0, 10));
    var _iterator__ex2g4s = this_0.iterator_jk1svi_k$();
    while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
      var item = _iterator__ex2g4s.next_20eer_k$();
      var tmp$ret$2 = to(item, caption($this, $this.services_1.words_1.number_no5e03_k$(item)));
      destination.add_utx5q5_k$(tmp$ret$2);
    }
    tmp = destination;
  } else {
    tmp = emptyList();
  }
  var yLabels = tmp;
  var line_0 = 14.0 + 4.0;
  var tmp$ret$3;
  $l$block: {
    var iterator = yLabels.iterator_jk1svi_k$();
    if (!iterator.hasNext_bitz1p_k$()) {
      tmp$ret$3 = null;
      break $l$block;
    }
    var maxValue = iterator.next_20eer_k$().second_1.width_1 + 4.0;
    while (iterator.hasNext_bitz1p_k$()) {
      var v = iterator.next_20eer_k$().second_1.width_1 + 4.0;
      var a = maxValue;
      maxValue = Math.max(a, v);
    }
    tmp$ret$3 = maxValue;
  }
  var tmp0_elvis_lhs = tmp$ret$3;
  var right = box.right_1 - (tmp0_elvis_lhs == null ? 0.0 : tmp0_elvis_lhs);
  var tmp0 = listOf_0([$this.chart_1.showsXAxis_1, $this.chart_1.showsLegend_1]);
  var tmp$ret$7;
  $l$block_0: {
    var tmp_0;
    if (isInterface(tmp0, Collection)) {
      tmp_0 = tmp0.isEmpty_y1axqb_k$();
    } else {
      tmp_0 = false;
    }
    if (tmp_0) {
      tmp$ret$7 = 0;
      break $l$block_0;
    }
    var count = 0;
    var _iterator__ex2g4s_0 = tmp0.iterator_jk1svi_k$();
    while (_iterator__ex2g4s_0.hasNext_bitz1p_k$()) {
      var element = _iterator__ex2g4s_0.next_20eer_k$();
      if (element) {
        count = count + 1 | 0;
        checkCountOverflow(count);
      }
    }
    tmp$ret$7 = count;
  }
  var plot = new Plot($this, new Box(box.left_1, box.top_1, right, box.bottom_1 - line_0 * tmp$ret$7));
  if (get_isEmpty(plot.box_1))
    return Unit_instance;
  var _iterator__ex2g4s_1 = yLabels.iterator_jk1svi_k$();
  while (_iterator__ex2g4s_1.hasNext_bitz1p_k$()) {
    var _destruct__k2r9zo = _iterator__ex2g4s_1.next_20eer_k$();
    var value = _destruct__k2r9zo.component1_7eebsc_k$();
    var label = _destruct__k2r9zo.component2_7eebsb_k$();
    pass.shape_jf5kho_k$(line($this, plot.box_1.left_1, plot.y_ddyr3h_k$(value), plot.box_1.right_1, plot.y_ddyr3h_k$(value)), $this.axis_1.faded_i2m1pa_k$(0.25), new Stroke(0.5));
    label.draw_1(pass, plot.box_1.right_1 + 4.0, plot.y_ddyr3h_k$(value) - 14.0 / 2);
  }
  if ($this.chart_1.showsXAxis_1) {
    drawXLabels($this, pass, plot);
  }
  if ($this.chart_1.showsLegend_1) {
    drawLegend($this, pass, box.left_1, box.bottom_1 - 14.0);
  }
  drawMarks($this, pass, plot);
  var tmp1_safe_receiver = $this.chart_1.goal_1;
  if (tmp1_safe_receiver == null)
    null;
  else {
    pass.shape_jf5kho_k$(line($this, plot.box_1.left_1, plot.y_ddyr3h_k$(tmp1_safe_receiver), plot.box_1.right_1, plot.y_ddyr3h_k$(tmp1_safe_receiver)), $this.axis_1.faded_i2m1pa_k$(0.6), new Stroke(1.0, Cap_Round_getInstance(), listOf_0([3.0, 4.0])));
  }
  var tmp2_safe_receiver = $this.chart_1.annotation_1;
  if (tmp2_safe_receiver == null)
    null;
  else {
    drawAnnotation($this, pass, plot, tmp2_safe_receiver);
  }
}
function drawXLabels($this, pass, plot) {
  var free = plot.box_1.left_1 - 4.0;
  var tmp0_safe_receiver = $this.xSpan_1;
  var tmp;
  if (tmp0_safe_receiver == null) {
    tmp = null;
  } else {
    var this_0 = ticks(tmp0_safe_receiver, 4);
    var destination = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(this_0, 10));
    var _iterator__ex2g4s = this_0.iterator_jk1svi_k$();
    while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
      var item = _iterator__ex2g4s.next_20eer_k$();
      var tmp$ret$4 = to(plot.x_3qs74x_k$(item, tmp0_safe_receiver), $this.services_1.words_1.number_no5e03_k$(item));
      destination.add_utx5q5_k$(tmp$ret$4);
    }
    tmp = destination;
  }
  var tmp1_elvis_lhs = tmp;
  var tmp_0;
  if (tmp1_elvis_lhs == null) {
    var this_1 = $this.names_1;
    var destination_0 = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(this_1, 10));
    var index = 0;
    var _iterator__ex2g4s_0 = this_1.iterator_jk1svi_k$();
    while (_iterator__ex2g4s_0.hasNext_bitz1p_k$()) {
      var item_0 = _iterator__ex2g4s_0.next_20eer_k$();
      var _unary__edvuaz = index;
      index = _unary__edvuaz + 1 | 0;
      var index_0 = checkIndexOverflow(_unary__edvuaz);
      var tmp$ret$7 = to(plot.middleOfBand_848tjr_k$(index_0), item_0);
      destination_0.add_utx5q5_k$(tmp$ret$7);
    }
    tmp_0 = destination_0;
  } else {
    tmp_0 = tmp1_elvis_lhs;
  }
  var labels = tmp_0;
  var _iterator__ex2g4s_1 = labels.iterator_jk1svi_k$();
  $l$loop: while (_iterator__ex2g4s_1.hasNext_bitz1p_k$()) {
    var _destruct__k2r9zo = _iterator__ex2g4s_1.next_20eer_k$();
    var at = _destruct__k2r9zo.component1_7eebsc_k$();
    var text = _destruct__k2r9zo.component2_7eebsb_k$();
    var label = caption($this, text);
    var width = label.width_1;
    var left = $this.xSpan_1 == null ? at - width / 2 : at;
    if (left < free || left + width > plot.box_1.right_1 + 4.0)
      continue $l$loop;
    label.draw_1(pass, left, plot.box_1.bottom_1 + 4.0);
    free = left + width + 2;
  }
}
function drawLegend($this, pass, start, top) {
  var left = start;
  var _iterator__ex2g4s = $this.chart_1.series_1.iterator_jk1svi_k$();
  while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
    var name = _iterator__ex2g4s.next_20eer_k$();
    var label = caption($this, name);
    pass.shape$default_tljjya_k$(new Oval(boxAround(left + 4, top + 14.0 / 2, 3.5)), colorOf($this, name));
    label.draw_1(pass, left + 11, top);
    left = left + (label.width_1 + 20);
  }
}
function drawMarks($this, pass, plot) {
  var all = toList(get_indices_0($this.chart_1.points_1));
  var destination = LinkedHashMap.new_kotlin_collections_LinkedHashMap_ga0any_k$();
  var _iterator__ex2g4s = all.iterator_jk1svi_k$();
  while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
    var element = _iterator__ex2g4s.next_20eer_k$();
    var tmp0_elvis_lhs = $this.chart_1.points_1.get_c1px32_k$(element).series_1;
    var key = tmp0_elvis_lhs == null ? '' : tmp0_elvis_lhs;
    var value = destination.get_wei43m_k$(key);
    var tmp;
    if (value == null) {
      var answer = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
      destination.put_4fpzoq_k$(key, answer);
      tmp = answer;
    } else {
      tmp = value;
    }
    var list = tmp;
    list.add_utx5q5_k$(element);
  }
  var bySeries = destination;
  var marks = $this.chart_1.marks_1;
  if (marks instanceof Bars) {
    var _iterator__ex2g4s_0 = all.iterator_jk1svi_k$();
    while (_iterator__ex2g4s_0.hasNext_bitz1p_k$()) {
      var index = _iterator__ex2g4s_0.next_20eer_k$();
      var width = !(marks.widthShare_1 == null) ? marks.widthShare_1 * ($this.xSpan_1 == null ? plot.band_1 : 10.0) : all.get_size_woubt6_k$() === 1 ? 28.0 : $this.xSpan_1 == null ? plot.band_1 * 0.7 : 4.0;
      var _destruct__k2r9zo = to(plot.y_ddyr3h_k$($this.floors_1.get_c1px32_k$(index)), plot.y_ddyr3h_k$($this.tops_1.get_c1px32_k$(index)));
      var from = _destruct__k2r9zo.component1_7eebsc_k$();
      var to_0 = _destruct__k2r9zo.component2_7eebsb_k$();
      var tmp_0 = plot.xOfPoint_te8nqh_k$(index) - width / 2;
      var tmp_1 = Math.min(from, to_0);
      var tmp_2 = plot.xOfPoint_te8nqh_k$(index) + width / 2;
      var tmp$ret$7 = Math.max(from, to_0);
      var bar = new Box(tmp_0, tmp_1, tmp_2, tmp$ret$7);
      var tmp0_elvis_lhs_0 = marks.radius_1;
      var tmp0 = tmp0_elvis_lhs_0 == null ? width : tmp0_elvis_lhs_0;
      var tmp0_0 = get_width(bar);
      var b = get_height(bar);
      var b_0 = Math.min(tmp0_0, b) / 2;
      var tmp$ret$9 = Math.min(tmp0, b_0);
      pass.shape$default_g5u755_k$(new Rounded(bar, tmp$ret$9), drawMarks$fill($this, pass, $this.chart_1.points_1.get_c1px32_k$(index), bar));
    }
  } else {
    if (equals(marks, Points_instance) || equals(marks, LonePoint_instance)) {
      var _iterator__ex2g4s_1 = all.iterator_jk1svi_k$();
      while (_iterator__ex2g4s_1.hasNext_bitz1p_k$()) {
        var index_0 = _iterator__ex2g4s_1.next_20eer_k$();
        var dot = boxAround(plot.xOfPoint_te8nqh_k$(index_0), plot.y_ddyr3h_k$($this.tops_1.get_c1px32_k$(index_0)), equals(marks, LonePoint_instance) ? 5.4 : 4.0);
        pass.shape$default_g5u755_k$(new Oval(dot), drawMarks$fill($this, pass, $this.chart_1.points_1.get_c1px32_k$(index_0), plot.box_1));
      }
    } else {
      if (equals(marks, Area_instance)) {
        var _iterator__ex2g4s_2 = bySeries.get_entries_p20ztl_k$().iterator_jk1svi_k$();
        while (_iterator__ex2g4s_2.hasNext_bitz1p_k$()) {
          var _destruct__k2r9zo_0 = _iterator__ex2g4s_2.next_20eer_k$();
          var series = _destruct__k2r9zo_0.get_key_18j28a_k$();
          var indexes = _destruct__k2r9zo_0.get_value_j01efc_k$();
          pass.shape$default_g5u755_k$(drawMarks$area($this, plot, indexes), drawMarks$fill_0($this, pass, plot, series));
        }
      } else {
        if (marks instanceof Line_0) {
          if (!(marks.fillFrom_1 == null)) {
            var under = drawMarks$area($this, plot, all);
            var this_0 = listOf_0([marks.fillFrom_1, marks.fillTo_1]);
            var destination_0 = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(this_0, 10));
            var _iterator__ex2g4s_3 = this_0.iterator_jk1svi_k$();
            while (_iterator__ex2g4s_3.hasNext_bitz1p_k$()) {
              var item = _iterator__ex2g4s_3.next_20eer_k$();
              var tmp$ret$15 = pass.color_ika3yj_k$(_get_tone__debuvt($this).faded_i2m1pa_k$(item));
              destination_0.add_utx5q5_k$(tmp$ret$15);
            }
            var colors = destination_0;
            pass.shape$default_g5u755_k$(under, new Linear(0.0, under.get_bounds_bj99ku_k$().top_1, 0.0, under.get_bounds_bj99ku_k$().bottom_1, colors, listOf_0([0.0, 1.0])));
          }
          var solid = new Stroke(marks.width_1, Cap_Round_getInstance());
          var tmp1_elvis_lhs = $this.chart_1.split_1;
          var split = tmp1_elvis_lhs == null ? last(all) : tmp1_elvis_lhs;
          var _iterator__ex2g4s_4 = bySeries.get_entries_p20ztl_k$().iterator_jk1svi_k$();
          while (_iterator__ex2g4s_4.hasNext_bitz1p_k$()) {
            var _destruct__k2r9zo_1 = _iterator__ex2g4s_4.next_20eer_k$();
            var series_0 = _destruct__k2r9zo_1.get_key_18j28a_k$();
            var indexes_0 = _destruct__k2r9zo_1.get_value_j01efc_k$();
            var destination_1 = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
            var _iterator__ex2g4s_5 = indexes_0.iterator_jk1svi_k$();
            while (_iterator__ex2g4s_5.hasNext_bitz1p_k$()) {
              var element_0 = _iterator__ex2g4s_5.next_20eer_k$();
              if (element_0 <= split) {
                destination_1.add_utx5q5_k$(element_0);
              }
            }
            pass.shape_ruiwh7_k$(new Drawn(drawMarks$curve($this, plot, destination_1, $this.tops_1)), drawMarks$fill_0($this, pass, plot, series_0), solid);
          }
          var dotted = solid.copy$default_1vfnbi_k$(VOID, VOID, listOf_0([marks.width_1 * 0.1, marks.width_1 * 2.4]));
          if (split < last(all)) {
            pass.shape_ruiwh7_k$(new Drawn(drawMarks$curve($this, plot, drop(all, split), $this.tops_1)), drawMarks$fill_0($this, pass, plot, '', 0.45), dotted);
          }
        } else {
          noWhenBranchMatchedException();
        }
      }
    }
  }
}
function drawAnnotation($this, pass, plot, note) {
  var _destruct__k2r9zo = to(plot.xOfPoint_te8nqh_k$(note.point_1), plot.y_ddyr3h_k$($this.tops_1.get_c1px32_k$(note.point_1)));
  var x = _destruct__k2r9zo.component1_7eebsc_k$();
  var y = _destruct__k2r9zo.component2_7eebsb_k$();
  var tmp0_safe_receiver = $this.chart_1.points_1.get_c1px32_k$(note.point_1).color_1;
  var tmp;
  if (tmp0_safe_receiver == null) {
    tmp = null;
  } else {
    tmp = $this.seen_1(get_paint(tmp0_safe_receiver)).get_colors_c05661_k$().get_c1px32_k$(0);
  }
  var tmp1_elvis_lhs = tmp;
  var color = tmp1_elvis_lhs == null ? _get_tone__debuvt($this) : tmp1_elvis_lhs;
  if (note.hasRule_1) {
    pass.shape_jf5kho_k$(line($this, x, plot.box_1.top_1, x, plot.box_1.bottom_1), $this.axis_1.faded_i2m1pa_k$(0.5), new Stroke(1.0));
  }
  pass.shape$default_tljjya_k$(new Oval(boxAround(x, y, note.dot_1)), color.faded_i2m1pa_k$(0.25));
  pass.shape$default_tljjya_k$(new Oval(boxAround(x, y, note.dot_1 / 2)), color);
  var tmp2_elvis_lhs = note.label_1;
  var tmp_0;
  if (tmp2_elvis_lhs == null) {
    return Unit_instance;
  } else {
    tmp_0 = tmp2_elvis_lhs;
  }
  var label = caption($this, tmp_0, 500);
  var clear = note.dot_1 + 4.0;
  var above = y - clear - label.height_1;
  var left = !note.hasRule_1 && above >= plot.box_1.top_1 ? x - label.width_1 / 2 : x > get_centerX(plot.box_1) ? x - clear - label.width_1 : x + clear;
  var b = plot.box_1.right_1 - label.width_1;
  var tmp0 = Math.min(left, b);
  var b_0 = plot.box_1.left_1;
  var tmp_1 = Math.max(tmp0, b_0);
  var b_1 = plot.box_1.top_1;
  var tmp$ret$4 = Math.max(above, b_1);
  label.draw_1(pass, tmp_1, tmp$ret$4);
}
function spoken($this) {
  var points = $this.chart_1.points_1;
  var tmp;
  if (points.get_size_woubt6_k$() <= 12) {
    tmp = points;
  } else {
    var tmp_0 = first(points);
    var tmp$ret$0;
    $l$block: {
      var iterator = points.iterator_jk1svi_k$();
      if (!iterator.hasNext_bitz1p_k$())
        throw NoSuchElementException.new_kotlin_NoSuchElementException_wy3d4q_k$();
      var minElem = iterator.next_20eer_k$();
      if (!iterator.hasNext_bitz1p_k$()) {
        tmp$ret$0 = minElem;
        break $l$block;
      }
      var minValue = minElem.value_1;
      do {
        var e = iterator.next_20eer_k$();
        var v = e.value_1;
        if (compareTo(minValue, v) > 0) {
          minElem = e;
          minValue = v;
        }
      }
       while (iterator.hasNext_bitz1p_k$());
      tmp$ret$0 = minElem;
    }
    var tmp_1 = tmp$ret$0;
    var tmp$ret$3;
    $l$block_0: {
      var iterator_0 = points.iterator_jk1svi_k$();
      if (!iterator_0.hasNext_bitz1p_k$())
        throw NoSuchElementException.new_kotlin_NoSuchElementException_wy3d4q_k$();
      var maxElem = iterator_0.next_20eer_k$();
      if (!iterator_0.hasNext_bitz1p_k$()) {
        tmp$ret$3 = maxElem;
        break $l$block_0;
      }
      var maxValue = maxElem.value_1;
      do {
        var e_0 = iterator_0.next_20eer_k$();
        var v_0 = e_0.value_1;
        if (compareTo(maxValue, v_0) < 0) {
          maxElem = e_0;
          maxValue = v_0;
        }
      }
       while (iterator_0.hasNext_bitz1p_k$());
      tmp$ret$3 = maxElem;
    }
    var this_0 = distinct(listOf_0([tmp_0, tmp_1, tmp$ret$3, last(points)]));
    var tmp_2 = ChartView$spoken$lambda(points);
    var tmp$ret$7 = new sam$kotlin_Comparator$0_0(tmp_2);
    tmp = sortedWith(this_0, tmp$ret$7);
  }
  var told = tmp;
  var destination = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(told, 10));
  var _iterator__ex2g4s = told.iterator_jk1svi_k$();
  while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
    var item = _iterator__ex2g4s.next_20eer_k$();
    var this_1 = item.label_1;
    var tmp_3;
    if (item.x_1 == null) {
      tmp_3 = this_1;
    } else {
      tmp_3 = null;
    }
    var tmp$ret$11 = tmp_3;
    var tmp$ret$10 = joinToString_0(listOfNotNull([item.series_1, tmp$ret$11, $this.services_1.words_1.number_no5e03_k$(item.value_1)]), ' ');
    destination.add_utx5q5_k$(tmp$ret$10);
  }
  var values = destination;
  var tmp_4 = plus_0(listOfNotNull_0($this.label_1), values);
  var tmp0_safe_receiver = $this.chart_1.annotation_1;
  return joinToString_0(plus_0(tmp_4, listOfNotNull_0(tmp0_safe_receiver == null ? null : tmp0_safe_receiver.label_1)));
}
function caption($this, text, weight) {
  weight = weight === VOID ? 400 : weight;
  return (new TextView($this.services_1, text, $this.inside_1.caption_quilar_k$(11.0, weight, get_paint($this.axis_1)))).view_1.measure_luen6c_k$(new Constraints());
}
function colorOf($this, series) {
  var tmp = $this.seen_1;
  var tmp_0 = get_palette();
  var a = $this.chart_1.series_1.indexOf_si1fv9_k$(series);
  var tmp$ret$0 = Math.max(a, 0);
  return tmp(get_paint($this.inside_1.role_wr68n8_k$(tmp_0.get_c1px32_k$(tmp$ret$0 % get_palette().get_size_woubt6_k$() | 0)))).get_colors_c05661_k$().get_c1px32_k$(0);
}
function line($this, fromX, fromY, toX, toY) {
  return new Drawn(listOf_0([new Move(fromX, fromY), new Line(toX, toY)]));
}
function curve($this, points) {
  var destination = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(points, 10));
  var index = 0;
  var _iterator__ex2g4s = points.iterator_jk1svi_k$();
  while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
    var item = _iterator__ex2g4s.next_20eer_k$();
    var _unary__edvuaz = index;
    index = _unary__edvuaz + 1 | 0;
    var tmp0 = checkIndexOverflow(_unary__edvuaz);
    var tmp$ret$2;
    $l$block_0: {
      var x = item.component1_7eebsc_k$();
      var y = item.component2_7eebsb_k$();
      if (tmp0 === 0) {
        tmp$ret$2 = new Move(x, y);
        break $l$block_0;
      }
      if (!$this.chart_1.isSmooth_1) {
        tmp$ret$2 = new Line(x, y);
        break $l$block_0;
      }
      var a = tmp0 - 2 | 0;
      var tmp$ret$3 = Math.max(a, 0);
      var _destruct__k2r9zo = points.get_c1px32_k$(tmp$ret$3);
      var beforeX = _destruct__k2r9zo.component1_7eebsc_k$();
      var beforeY = _destruct__k2r9zo.component2_7eebsb_k$();
      var _destruct__k2r9zo_0 = points.get_c1px32_k$(tmp0 - 1 | 0);
      var fromX = _destruct__k2r9zo_0.component1_7eebsc_k$();
      var fromY = _destruct__k2r9zo_0.component2_7eebsb_k$();
      var tmp0_0 = tmp0 + 1 | 0;
      var b = get_lastIndex_0(points);
      var tmp$ret$4 = Math.min(tmp0_0, b);
      var _destruct__k2r9zo_1 = points.get_c1px32_k$(tmp$ret$4);
      var afterX = _destruct__k2r9zo_1.component1_7eebsc_k$();
      var afterY = _destruct__k2r9zo_1.component2_7eebsb_k$();
      tmp$ret$2 = new Cubic(fromX + (x - beforeX) / 6, fromY + (y - beforeY) / 6, x - (afterX - fromX) / 6, y - (afterY - fromY) / 6, x, y);
    }
    destination.add_utx5q5_k$(tmp$ret$2);
  }
  return destination;
}
function ChartView$seen$lambda(it) {
  return it;
}
function ChartView$view$lambda$lambda$lambda$lambda$lambda(this$0, $pass, $box) {
  return () => {
    draw(this$0, $pass, $box);
    return Unit_instance;
  };
}
function ChartView$view$lambda$lambda$lambda$lambda($pass, this$0, $box) {
  return () => {
    $pass.unjudged_xuingy_k$(ChartView$view$lambda$lambda$lambda$lambda$lambda(this$0, $pass, $box));
    return Unit_instance;
  };
}
function ChartView$view$lambda$lambda$lambda($pass, this$0, $box) {
  return () => {
    $pass.heard_yr84c2_k$(ChartView$view$lambda$lambda$lambda$lambda($pass, this$0, $box));
    return Unit_instance;
  };
}
function ChartView$view$lambda$lambda($width, $height, this$0) {
  return (pass, x, y) => {
    var box = boxAt(x, y, $width, $height);
    var tmp;
    if (this$0.chart_1.points_1.isEmpty_y1axqb_k$()) {
      return Unit_instance;
    }
    var tmp_0;
    var tmp0 = $width;
    var b = $height;
    if (Math.min(tmp0, b) < 14.0) {
      pass.judgeRoom_qpk27s_k$('a Chart', box);
      tmp_0 = Unit_instance;
    }
    this$0.seen_1 = pass.markPaints_gbzwgu_k$(box);
    var tmp_1 = this$0;
    var tmp0_safe_receiver = this$0.color_1;
    var tmp_2;
    if (tmp0_safe_receiver == null) {
      tmp_2 = null;
    } else {
      tmp_2 = this$0.seen_1(tmp0_safe_receiver);
    }
    var tmp1_elvis_lhs = tmp_2;
    tmp_1.paint_1 = tmp1_elvis_lhs == null ? get_paint(pass.legible_vv76dq_k$(this$0.inside_1.role_wr68n8_k$('primary'), box)) : tmp1_elvis_lhs;
    var tmp_3 = spoken(this$0);
    pass.sayInstead_dcdzp_k$(box, tmp_3, ChartView$view$lambda$lambda$lambda(pass, this$0, box));
    return Unit_instance;
  };
}
function ChartView$view$lambda(this$0) {
  return (room) => {
    var this_0 = listOf_0([room.maxWidth_1, room.maxHeight_1]);
    var destination = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(this_0, 10));
    var _iterator__ex2g4s = this_0.iterator_jk1svi_k$();
    while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
      var item = _iterator__ex2g4s.next_20eer_k$();
      var tmp$ret$2 = isFinite(item) ? item : 100.0;
      destination.add_utx5q5_k$(tmp$ret$2);
    }
    var width = destination.get_c1px32_k$(0);
    var height = destination.get_c1px32_k$(1);
    return new Measured(width, height, VOID, VOID, ChartView$view$lambda$lambda(width, height, this$0));
  };
}
function drawMarks$fill(this$0, $pass, point, box) {
  var tmp;
  if (this$0.chart_1.get_hasSeries_3s6xoo_k$()) {
    var tmp0_elvis_lhs = point.series_1;
    var tmp$ret$0 = tmp0_elvis_lhs == null ? '' : tmp0_elvis_lhs;
    tmp = new Solid($pass.color_ika3yj_k$(colorOf(this$0, tmp$ret$0)));
  } else {
    var tmp0_safe_receiver = point.color_1;
    var tmp1_safe_receiver = tmp0_safe_receiver == null ? null : get_paint(tmp0_safe_receiver);
    var tmp_0;
    if (tmp1_safe_receiver == null) {
      tmp_0 = null;
    } else {
      tmp_0 = this$0.seen_1(tmp1_safe_receiver);
    }
    var tmp2_elvis_lhs = tmp_0;
    tmp = $pass.fill_5juj8q_k$(tmp2_elvis_lhs == null ? this$0.paint_1 : tmp2_elvis_lhs, box, point.opacity_1);
  }
  return tmp;
}
function drawMarks$fill_0(this$0, $pass, $plot, series, opacity) {
  opacity = opacity === VOID ? 1.0 : opacity;
  return this$0.chart_1.get_hasSeries_3s6xoo_k$() ? new Solid($pass.color_ika3yj_k$(colorOf(this$0, series))) : $pass.fill_5juj8q_k$(this$0.paint_1, $plot.box_1, opacity);
}
function drawMarks$curve(this$0, $plot, indexes, heights) {
  var destination = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(indexes, 10));
  var _iterator__ex2g4s = indexes.iterator_jk1svi_k$();
  while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
    var item = _iterator__ex2g4s.next_20eer_k$();
    var tmp$ret$2 = to($plot.xOfPoint_te8nqh_k$(item), $plot.y_ddyr3h_k$(heights.get_c1px32_k$(item)));
    destination.add_utx5q5_k$(tmp$ret$2);
  }
  return curve(this$0, destination);
}
function drawMarks$area(this$0, $plot, indexes) {
  var back = drawMarks$curve(this$0, $plot, reversed(indexes), this$0.floors_1);
  return new Drawn(plus(plus_0(plus(drawMarks$curve(this$0, $plot, indexes, this$0.tops_1), new Line($plot.xOfPoint_te8nqh_k$(last(indexes)), $plot.y_ddyr3h_k$(this$0.floors_1.get_c1px32_k$(last(indexes))))), drop(back, 1)), Close_instance));
}
function ChartView$spoken$lambda($points) {
  return (a, b) => {
    var tmp = $points.indexOf_si1fv9_k$(a);
    var tmp$ret$2 = $points.indexOf_si1fv9_k$(b);
    return compareValues(tmp, tmp$ret$2);
  };
}
function stepOf(span, steps) {
  _init_properties_ChartView_kt__xnfydr();
  var this_0 = span.get_endInclusive_r07xpi_k$() - span.get_start_iypx6h_k$();
  var tmp;
  if (this_0 > 1.0E-300) {
    tmp = this_0;
  } else {
    tmp = null;
  }
  var tmp0_safe_receiver = tmp;
  var tmp1_elvis_lhs = tmp0_safe_receiver == null ? null : tmp0_safe_receiver / steps;
  var tmp_0;
  if (tmp1_elvis_lhs == null) {
    return 1.0;
  } else {
    tmp_0 = tmp1_elvis_lhs;
  }
  var rough = tmp_0;
  var x = log10(rough);
  var x_0 = Math.floor(x);
  var power = Math.pow(10.0, x_0);
  var tmp0 = listOf_0([1.0, 2.0, 2.5, 5.0, 10.0]);
  var tmp$ret$5;
  $l$block: {
    var _iterator__ex2g4s = tmp0.iterator_jk1svi_k$();
    while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
      var element = _iterator__ex2g4s.next_20eer_k$();
      if (rough / power <= element || element === 10.0) {
        tmp$ret$5 = element;
        break $l$block;
      }
    }
    throw NoSuchElementException.new_kotlin_NoSuchElementException_eborbh_k$('Collection contains no element matching the predicate.');
  }
  return power * tmp$ret$5;
}
function rounded(span, steps) {
  _init_properties_ChartView_kt__xnfydr();
  var step = stepOf(span, steps);
  var x = span.get_start_iypx6h_k$() / step;
  var start = Math.floor(x) * step;
  var x_0 = span.get_endInclusive_r07xpi_k$() / step - 1.0E-9;
  var tmp0 = Math.ceil(x_0) * step;
  var b = start + step;
  var tmp$ret$2 = Math.max(tmp0, b);
  return rangeTo(start, tmp$ret$2);
}
function ticks(span, steps) {
  _init_properties_ChartView_kt__xnfydr();
  var step = stepOf(span, steps);
  var x = span.get_start_iypx6h_k$() / step - 1.0E-9;
  var first = Math.ceil(x);
  var this_0 = numberRangeToNumber(0, imul_0(2, steps));
  var destination = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(this_0, 10));
  var inductionVariable = this_0.first_1;
  var last = this_0.last_1;
  if (inductionVariable <= last)
    do {
      var item = inductionVariable;
      inductionVariable = inductionVariable + 1 | 0;
      var tmp$ret$3 = (first + item) * step;
      destination.add_utx5q5_k$(tmp$ret$3);
    }
     while (!(item === last));
  var list = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
  var _iterator__ex2g4s = destination.iterator_jk1svi_k$();
  $l$loop: while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
    var item_0 = _iterator__ex2g4s.next_20eer_k$();
    if (!(item_0 <= span.get_endInclusive_r07xpi_k$() + step * 1.0E-9))
      break $l$loop;
    list.add_utx5q5_k$(item_0);
  }
  var destination_0 = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(list, 10));
  var _iterator__ex2g4s_0 = list.iterator_jk1svi_k$();
  while (_iterator__ex2g4s_0.hasNext_bitz1p_k$()) {
    var item_1 = _iterator__ex2g4s_0.next_20eer_k$();
    var tmp;
    if (Math.abs(item_1) < step * 1.0E-9) {
      tmp = 0.0;
    } else {
      tmp = item_1;
    }
    var tmp$ret$8 = tmp;
    destination_0.add_utx5q5_k$(tmp$ret$8);
  }
  return destination_0;
}
var properties_initialized_ChartView_kt_670dl9;
function _init_properties_ChartView_kt__xnfydr() {
  if (!properties_initialized_ChartView_kt_670dl9) {
    properties_initialized_ChartView_kt_670dl9 = true;
    palette = listOf_0(['primary', 'tertiary', 'secondary', 'error', 'inversePrimary', 'outline']);
  }
}
function get_width(_this__u8e3s4) {
  return _this__u8e3s4.right_1 - _this__u8e3s4.left_1;
}
function get_height(_this__u8e3s4) {
  return _this__u8e3s4.bottom_1 - _this__u8e3s4.top_1;
}
function get_centerX(_this__u8e3s4) {
  return (_this__u8e3s4.left_1 + _this__u8e3s4.right_1) / 2;
}
function get_centerY(_this__u8e3s4) {
  return (_this__u8e3s4.top_1 + _this__u8e3s4.bottom_1) / 2;
}
function get_isEmpty(_this__u8e3s4) {
  return !(_this__u8e3s4.right_1 > _this__u8e3s4.left_1 && _this__u8e3s4.bottom_1 > _this__u8e3s4.top_1);
}
function x_0(_this__u8e3s4, share) {
  return _this__u8e3s4.left_1 + share * get_width(_this__u8e3s4);
}
function y_0(_this__u8e3s4, share) {
  return _this__u8e3s4.top_1 + share * get_height(_this__u8e3s4);
}
function boxAt(x, y, width, height) {
  return new Box(x, y, x + width, y + height);
}
function boxAround(x, y, radius) {
  return new Box(x - radius, y - radius, x + radius, y + radius);
}
function grown(_this__u8e3s4, by) {
  return new Box(_this__u8e3s4.left_1 - by, _this__u8e3s4.top_1 - by, _this__u8e3s4.right_1 + by, _this__u8e3s4.bottom_1 + by);
}
function within(_this__u8e3s4, other) {
  var tmp0 = _this__u8e3s4.left_1;
  var b = other.left_1;
  var tmp = Math.max(tmp0, b);
  var tmp0_0 = _this__u8e3s4.top_1;
  var b_0 = other.top_1;
  var tmp_0 = Math.max(tmp0_0, b_0);
  var tmp0_1 = _this__u8e3s4.right_1;
  var b_1 = other.right_1;
  var tmp_1 = Math.min(tmp0_1, b_1);
  var tmp0_2 = _this__u8e3s4.bottom_1;
  var b_2 = other.bottom_1;
  var tmp$ret$3 = Math.min(tmp0_2, b_2);
  return new Box(tmp, tmp_0, tmp_1, tmp$ret$3);
}
function liesIn(_this__u8e3s4, other) {
  return within(_this__u8e3s4, other).equals(_this__u8e3s4);
}
function with_0(_this__u8e3s4, other) {
  var tmp0 = _this__u8e3s4.left_1;
  var b = other.left_1;
  var tmp = Math.min(tmp0, b);
  var tmp0_0 = _this__u8e3s4.top_1;
  var b_0 = other.top_1;
  var tmp_0 = Math.min(tmp0_0, b_0);
  var tmp0_1 = _this__u8e3s4.right_1;
  var b_1 = other.right_1;
  var tmp_1 = Math.max(tmp0_1, b_1);
  var tmp0_2 = _this__u8e3s4.bottom_1;
  var b_2 = other.bottom_1;
  var tmp$ret$3 = Math.max(tmp0_2, b_2);
  return new Box(tmp, tmp_0, tmp_1, tmp$ret$3);
}
function holds(_this__u8e3s4, point) {
  var tmp;
  var containsLower = _this__u8e3s4.left_1;
  var containsUpper = _this__u8e3s4.right_1;
  var containsArg = point.x_1;
  if (containsLower <= containsArg ? containsArg <= containsUpper : false) {
    var containsLower_0 = _this__u8e3s4.top_1;
    var containsUpper_0 = _this__u8e3s4.bottom_1;
    var containsArg_0 = point.y_1;
    tmp = containsLower_0 <= containsArg_0 ? containsArg_0 <= containsUpper_0 : false;
  } else {
    tmp = false;
  }
  return tmp;
}
function samples(_this__u8e3s4) {
  var shares = listOf_0([0.5, 0.15, 0.85]);
  var destination = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
  var _iterator__ex2g4s = shares.iterator_jk1svi_k$();
  while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
    var element = _iterator__ex2g4s.next_20eer_k$();
    var destination_0 = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(shares, 10));
    var _iterator__ex2g4s_0 = shares.iterator_jk1svi_k$();
    while (_iterator__ex2g4s_0.hasNext_bitz1p_k$()) {
      var item = _iterator__ex2g4s_0.next_20eer_k$();
      var tmp$ret$7 = new Point(x_0(_this__u8e3s4, item), y_0(_this__u8e3s4, element));
      destination_0.add_utx5q5_k$(tmp$ret$7);
    }
    var list = destination_0;
    addAll(destination, list);
  }
  return destination;
}
var Companion_instance_18;
function Companion_getInstance_18() {
  return Companion_instance_18;
}
function outside($this, point) {
  var _destruct__k2r9zo = to(point.x_1 - get_centerX($this.bounds_1), point.y_1 - get_centerY($this.bounds_1));
  var x = _destruct__k2r9zo.component1_7eebsc_k$();
  var y = _destruct__k2r9zo.component2_7eebsb_k$();
  var tmp0_safe_receiver = $this.corners_1;
  var tmp1_elvis_lhs = tmp0_safe_receiver == null ? null : tmp0_safe_receiver.get_c1px32_k$(y < 0 ? x < 0 ? 0 : 1 : x < 0 ? 3 : 2);
  var corner = tmp1_elvis_lhs == null ? $this.radius_1 : tmp1_elvis_lhs;
  var tmp = Math.abs(x) - get_width($this.bounds_1) / 2 + corner;
  var tmp$ret$1 = Math.abs(y);
  var _destruct__k2r9zo_0 = to(tmp, tmp$ret$1 - get_height($this.bounds_1) / 2 + corner);
  var across = _destruct__k2r9zo_0.component1_7eebsc_k$();
  var down = _destruct__k2r9zo_0.component2_7eebsb_k$();
  var a = Math.max(across, down);
  var tmp_0 = Math.min(a, 0.0);
  var tmp0 = Math.max(across, 0.0);
  var y_0 = Math.max(down, 0.0);
  return tmp_0 + hypot(tmp0, y_0) - corner;
}
function reach($this, point) {
  var tmp0 = (point.x_1 - get_centerX($this.bounds_1)) / get_width($this.bounds_1);
  var y = (point.y_1 - get_centerY($this.bounds_1)) / get_height($this.bounds_1);
  return 2 * hypot(tmp0, y);
}
function Outline$Drawn$polygons$delegate$lambda(this$0) {
  return () => {
    var tmp$ret$0 = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
    var all = mutableListOf([tmp$ret$0]);
    var _iterator__ex2g4s = this$0.segments_1.iterator_jk1svi_k$();
    while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
      var segment = _iterator__ex2g4s.next_20eer_k$();
      if (segment instanceof Move) {
        var element = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
        all.add_utx5q5_k$(element);
      }
      var tmp0_elvis_lhs = lastOrNull(last(all));
      var from = tmp0_elvis_lhs == null ? new Point(0.0, 0.0) : tmp0_elvis_lhs;
      var tmp0 = last(all);
      var tmp;
      if (equals(segment, Close_instance)) {
        tmp = take(last(all), 1);
      } else {
        var tmp_0;
        var tmp_1;
        if (segment instanceof Move) {
          tmp_1 = true;
        } else {
          tmp_1 = segment instanceof Line;
        }
        if (tmp_1) {
          tmp_0 = 0;
        } else {
          tmp_0 = 8;
        }
        var this_0 = numberRangeToNumber(0, tmp_0);
        var destination = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(this_0, 10));
        var inductionVariable = this_0.first_1;
        var last_0 = this_0.last_1;
        if (inductionVariable <= last_0)
          do {
            var item = inductionVariable;
            inductionVariable = inductionVariable + 1 | 0;
            var it = item;
            var tmp$ret$5 = segment.at_767ocb_k$(from, it / 8.0);
            destination.add_utx5q5_k$(tmp$ret$5);
          }
           while (!(item === last_0));
        tmp = destination;
      }
      var elements = tmp;
      addAll(tmp0, elements);
    }
    var destination_0 = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
    var _iterator__ex2g4s_0 = all.iterator_jk1svi_k$();
    while (_iterator__ex2g4s_0.hasNext_bitz1p_k$()) {
      var element_0 = _iterator__ex2g4s_0.next_20eer_k$();
      if (element_0.get_size_woubt6_k$() > 1) {
        destination_0.add_utx5q5_k$(element_0);
      }
    }
    return destination_0;
  };
}
function Outline$Drawn$_get_polygons_$ref_ske9dp() {
  return constructCallableReference((p0) => p0.get_polygons_migibi_k$(), 1, 0, 3);
}
var Close_instance;
function Close_getInstance() {
  return Close_instance;
}
var static_init_called_6;
function static_init_6() {
  if (static_init_called_6)
    return Unit_instance;
  static_init_called_6 = true;
  Face_System_instance = new Face_0('System', 0, Face_Default_getInstance());
  Face_Serif_instance_0 = new Face_0('Serif', 1, Face_Serif_getInstance());
  Face_Monospaced_instance_0 = new Face_0('Monospaced', 2, Face_Monospaced_getInstance());
  Face_App_instance = new Face_0('App', 3, Face_Default_getInstance());
}
var Face_System_instance;
var Face_Serif_instance_0;
var Face_Monospaced_instance_0;
var Face_App_instance;
function Face_System_getInstance() {
  static_init_6();
  return Face_System_instance;
}
function Face_Serif_getInstance_0() {
  static_init_6();
  return Face_Serif_instance_0;
}
function Face_Monospaced_getInstance_0() {
  static_init_6();
  return Face_Monospaced_instance_0;
}
function Face_App_getInstance() {
  static_init_6();
  return Face_App_instance;
}
function joined(_this__u8e3s4) {
  return bounded(joinToString_0(_this__u8e3s4, VOID, VOID, VOID, VOID, VOID, joined$lambda), 500);
}
function holds_0($this, $receiver, point, budget) {
  budget = budget === VOID ? $this.budget_1 : budget;
  var tmp;
  if (budget.spend_w6o5i_k$($receiver.outline_1.get_cost_wok8ba_k$())) {
    var it = $receiver.back_1.map_bruy38_k$(point);
    tmp = $receiver.halfLine_1 == null ? $receiver.outline_1.holds_cqw34s_k$(it) : $receiver.outline_1.distanceTo_mtjhb4_k$(it) <= $receiver.halfLine_1;
  } else {
    tmp = false;
  }
  return tmp;
}
function isShown($this, point) {
  var tmp;
  if (holds($this.visible_1, point)) {
    var tmp0 = $this.clips_1;
    var tmp$ret$0;
    $l$block_0: {
      var tmp_0;
      if (isInterface(tmp0, Collection)) {
        tmp_0 = tmp0.isEmpty_y1axqb_k$();
      } else {
        tmp_0 = false;
      }
      if (tmp_0) {
        tmp$ret$0 = true;
        break $l$block_0;
      }
      var _iterator__ex2g4s = tmp0.iterator_jk1svi_k$();
      while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
        var element = _iterator__ex2g4s.next_20eer_k$();
        if (!holds_0($this, element, point)) {
          tmp$ret$0 = false;
          break $l$block_0;
        }
      }
      tmp$ret$0 = true;
    }
    tmp = tmp$ret$0;
  } else {
    tmp = false;
  }
  return tmp;
}
function isStrong($this, opacity) {
  opacity = opacity === VOID ? 1.0 : opacity;
  return $this.alpha_1 * opacity >= 0.1 * $this.pale_1;
}
function noteFaintPoints($this, fill, place, backdrops, budget) {
  if (budget.get_isSpent_ziid8l_k$() || !isStrong($this, max_0(get_alphas(fill))) || !liesIn($this.onBitmap_k3t7w2_k$(place), $this.visible_1))
    return Unit_instance;
  var this_0 = listOf_0([new Point(place.left_1, place.top_1), new Point(place.right_1, place.top_1), new Point(place.left_1, place.bottom_1), new Point(place.right_1, place.bottom_1)]);
  var destination = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(this_0, 10));
  var _iterator__ex2g4s = this_0.iterator_jk1svi_k$();
  while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
    var item = _iterator__ex2g4s.next_20eer_k$();
    var tmp$ret$4 = backdrop($this, $this.onBitmap_k3t7w2_k$(place), VOID, VOID, listOf($this.matrix_1.map_bruy38_k$(item)), VOID, budget);
    destination.add_utx5q5_k$(tmp$ret$4);
  }
  var corners = destination;
  var this_1 = colorsIn(fill, place);
  var destination_0 = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(this_1, 10));
  var _iterator__ex2g4s_0 = this_1.iterator_jk1svi_k$();
  while (_iterator__ex2g4s_0.hasNext_bitz1p_k$()) {
    var item_0 = _iterator__ex2g4s_0.next_20eer_k$();
    var tmp$ret$7 = item_0.faded_i2m1pa_k$($this.alpha_1 / $this.pale_1);
    destination_0.add_utx5q5_k$(tmp$ret$7);
  }
  var colors = destination_0;
  var tmp;
  if (backdrops.get_size_woubt6_k$() > 1) {
    tmp = backdrops;
  } else {
    tmp = null;
  }
  var tmp0_elvis_lhs = tmp;
  var tmp$ret$10 = tmp0_elvis_lhs == null ? emptyList() : tmp0_elvis_lhs;
  var tmp0 = plus_0(tmp$ret$10, corners);
  var tmp$ret$11;
  $l$block: {
    var tmp_0;
    if (isInterface(tmp0, Collection)) {
      tmp_0 = tmp0.isEmpty_y1axqb_k$();
    } else {
      tmp_0 = false;
    }
    if (tmp_0) {
      tmp$ret$11 = 0;
      break $l$block;
    }
    var count = 0;
    var _iterator__ex2g4s_1 = tmp0.iterator_jk1svi_k$();
    while (_iterator__ex2g4s_1.hasNext_bitz1p_k$()) {
      var element = _iterator__ex2g4s_1.next_20eer_k$();
      var tmp$ret$13;
      $l$block_1: {
        var tmp_1;
        if (isInterface(colors, Collection)) {
          tmp_1 = colors.isEmpty_y1axqb_k$();
        } else {
          tmp_1 = false;
        }
        if (tmp_1) {
          tmp$ret$13 = false;
          break $l$block_1;
        }
        var _iterator__ex2g4s_2 = colors.iterator_jk1svi_k$();
        while (_iterator__ex2g4s_2.hasNext_bitz1p_k$()) {
          var element_0 = _iterator__ex2g4s_2.next_20eer_k$();
          if (!element.shows_dxrqru_k$(element_0, 3.0)) {
            tmp$ret$13 = true;
            break $l$block_1;
          }
        }
        tmp$ret$13 = false;
      }
      if (tmp$ret$13) {
        count = count + 1 | 0;
        checkCountOverflow(count);
      }
    }
    tmp$ret$11 = count;
  }
  var times = tmp$ret$11;
  var inductionVariable = 0;
  if (inductionVariable < times)
    do {
      var index = inductionVariable;
      inductionVariable = inductionVariable + 1 | 0;
      var tmp0_0 = $this.notes_1;
      var element_1 = 'ink is faint at a point';
      tmp0_0.add_utx5q5_k$(element_1);
    }
     while (inductionVariable < times);
}
function stronger($this, fill, place, backdrops, ratio) {
  var own = colorsIn(fill, place);
  var destination = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
  var _iterator__ex2g4s = own.iterator_jk1svi_k$();
  while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
    var element = _iterator__ex2g4s.next_20eer_k$();
    var tmp0_safe_receiver = strongerThan(backdrops, element, $this.alpha_1 / $this.pale_1, ratio);
    var tmp;
    if (tmp0_safe_receiver == null) {
      tmp = null;
    } else {
      tmp = to(element, tmp0_safe_receiver);
    }
    var tmp0_safe_receiver_0 = tmp;
    if (tmp0_safe_receiver_0 == null)
      null;
    else {
      destination.add_utx5q5_k$(tmp0_safe_receiver_0);
    }
  }
  var weak = destination;
  var tmp0_safe_receiver_1 = firstOrNull(weak);
  var tmp_0;
  if (tmp0_safe_receiver_1 == null) {
    tmp_0 = null;
  } else {
    var tmp_1;
    if (imul_0(2, weak.get_size_woubt6_k$()) > own.get_size_woubt6_k$() && $this.shows$default_lhrml3_k$(place)) {
      tmp_1 = tmp0_safe_receiver_1;
    } else {
      tmp_1 = null;
    }
    tmp_0 = tmp_1;
  }
  var tmp1_elvis_lhs = tmp_0;
  var tmp_2;
  if (tmp1_elvis_lhs == null) {
    return null;
  } else {
    tmp_2 = tmp1_elvis_lhs;
  }
  var _destruct__k2r9zo = tmp_2;
  var was = _destruct__k2r9zo.component1_7eebsc_k$();
  var stronger = _destruct__k2r9zo.component2_7eebsb_k$();
  var tmp$ret$11;
  $l$block: {
    var _iterator__ex2g4s_0 = backdrops.iterator_jk1svi_k$();
    while (_iterator__ex2g4s_0.hasNext_bitz1p_k$()) {
      var element_0 = _iterator__ex2g4s_0.next_20eer_k$();
      var result = element_0.grounds_1;
      if (!(result == null)) {
        tmp$ret$11 = result;
        break $l$block;
      }
    }
    tmp$ret$11 = null;
  }
  var tmp2_safe_receiver = tmp$ret$11;
  var tmp3_safe_receiver = tmp2_safe_receiver == null ? null : first(tmp2_safe_receiver);
  if (tmp3_safe_receiver == null)
    null;
  else {
    var tmp0 = $this.repairs_1;
    var element_1 = new Repair(was.faded_i2m1pa_k$($this.alpha_1).over_rxx5dy_k$(tmp3_safe_receiver).get_argb_woj09h_k$(), stronger.get_argb_woj09h_k$(), tmp3_safe_receiver.get_argb_woj09h_k$(), null);
    tmp0.add_utx5q5_k$(element_1);
  }
  return stronger;
}
function backdrops($this, place) {
  var tmp = $this.onBitmap_k3t7w2_k$(place);
  var tmp0 = samples(place);
  var tmp2_map_this = $this.matrix_1;
  var destination = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(tmp0, 10));
  var _iterator__ex2g4s = tmp0.iterator_jk1svi_k$();
  while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
    var item = _iterator__ex2g4s.next_20eer_k$();
    var tmp$ret$2 = tmp2_map_this.map_bruy38_k$(item);
    destination.add_utx5q5_k$(tmp$ret$2);
  }
  var _destruct__k2r9zo = to(tmp, destination);
  var there = _destruct__k2r9zo.component1_7eebsc_k$();
  var points = _destruct__k2r9zo.component2_7eebsb_k$();
  var this_0 = backdrop($this, there, VOID, VOID, points);
  var tmp_0;
  if (!(this_0.grounds_1 == null) && this_0.partialLayers_1.isEmpty_y1axqb_k$()) {
    tmp_0 = this_0;
  } else {
    tmp_0 = null;
  }
  var tmp0_safe_receiver = tmp_0;
  var tmp_1;
  if (tmp0_safe_receiver == null) {
    tmp_1 = null;
  } else {
    tmp_1 = listOf(tmp0_safe_receiver);
  }
  var tmp1_elvis_lhs = tmp_1;
  var tmp_2;
  if (tmp1_elvis_lhs == null) {
    var destination_0 = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(points, 10));
    var _iterator__ex2g4s_0 = points.iterator_jk1svi_k$();
    while (_iterator__ex2g4s_0.hasNext_bitz1p_k$()) {
      var item_0 = _iterator__ex2g4s_0.next_20eer_k$();
      var tmp$ret$9 = backdrop($this, there, VOID, VOID, listOf(item_0));
      destination_0.add_utx5q5_k$(tmp$ret$9);
    }
    tmp_2 = destination_0;
  } else {
    tmp_2 = tmp1_elvis_lhs;
  }
  return tmp_2;
}
function backdrop($this, place, count, inFade, samples_0, shared, budget) {
  count = count === VOID ? $this.grounds_1.get_size_woubt6_k$() : count;
  inFade = inFade === VOID ? false : inFade;
  samples_0 = samples_0 === VOID ? samples(place) : samples_0;
  shared = shared === VOID ? $this.clips_1 : shared;
  budget = budget === VOID ? $this.budget_1 : budget;
  var layers = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
  budget.spend_w6o5i_k$((count + shared.get_size_woubt6_k$() | 0) / 4 | 0);
  var cut = toSet_0(shared);
  var _iterator__ex2g4s = asReversed($this.grounds_1.subList_xle3r2_k$(0, count)).iterator_jk1svi_k$();
  $l$loop_2: while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
    var ground = _iterator__ex2g4s.next_20eer_k$();
    var it = within(ground.place_1, place);
    if (it.right_1 < it.left_1 || it.bottom_1 < it.top_1)
      continue $l$loop_2;
    if (!budget.spend_w6o5i_k$(imul_0(ground.clips_1.get_size_woubt6_k$(), samples_0.get_size_woubt6_k$()) / 4 | 0))
      break $l$loop_2;
    var edges = plus(minus(ground.clips_1, cut), ground.edge_1);
    var tmp$ret$3;
    $l$block: {
      var tmp;
      if (isInterface(samples_0, Collection)) {
        tmp = samples_0.isEmpty_y1axqb_k$();
      } else {
        tmp = false;
      }
      if (tmp) {
        tmp$ret$3 = 0;
        break $l$block;
      }
      var count_0 = 0;
      var _iterator__ex2g4s_0 = samples_0.iterator_jk1svi_k$();
      while (_iterator__ex2g4s_0.hasNext_bitz1p_k$()) {
        var element = _iterator__ex2g4s_0.next_20eer_k$();
        var tmp_0;
        if (holds(ground.place_1, element)) {
          var tmp$ret$5;
          $l$block_1: {
            var tmp_1;
            if (isInterface(edges, Collection)) {
              tmp_1 = edges.isEmpty_y1axqb_k$();
            } else {
              tmp_1 = false;
            }
            if (tmp_1) {
              tmp$ret$5 = true;
              break $l$block_1;
            }
            var _iterator__ex2g4s_1 = edges.iterator_jk1svi_k$();
            while (_iterator__ex2g4s_1.hasNext_bitz1p_k$()) {
              var element_0 = _iterator__ex2g4s_1.next_20eer_k$();
              if (!holds_0($this, element_0, element, budget)) {
                tmp$ret$5 = false;
                break $l$block_1;
              }
            }
            tmp$ret$5 = true;
          }
          tmp_0 = tmp$ret$5;
        } else {
          tmp_0 = false;
        }
        if (tmp_0) {
          count_0 = count_0 + 1 | 0;
          checkCountOverflow(count_0);
        }
      }
      tmp$ret$3 = count_0;
    }
    var hits = tmp$ret$3;
    if (hits === 0)
      continue $l$loop_2;
    var colors = ground.colorsAt_qeo4eo_k$(slice(samples_0, step(get_indices_0(samples_0), 4)), inFade);
    var element_1 = to(colors, hits === samples_0.get_size_woubt6_k$());
    layers.add_utx5q5_k$(element_1);
    var tmp_2;
    if (hits === samples_0.get_size_woubt6_k$()) {
      var tmp_3;
      if (colors == null) {
        tmp_3 = null;
      } else {
        var tmp$ret$8;
        $l$block_3: {
          var tmp_4;
          if (isInterface(colors, Collection)) {
            tmp_4 = colors.isEmpty_y1axqb_k$();
          } else {
            tmp_4 = false;
          }
          if (tmp_4) {
            tmp$ret$8 = true;
            break $l$block_3;
          }
          var _iterator__ex2g4s_2 = colors.iterator_jk1svi_k$();
          while (_iterator__ex2g4s_2.hasNext_bitz1p_k$()) {
            var element_2 = _iterator__ex2g4s_2.next_20eer_k$();
            if (!(element_2.alpha_1 > 0.98)) {
              tmp$ret$8 = false;
              break $l$block_3;
            }
          }
          tmp$ret$8 = true;
        }
        tmp_3 = tmp$ret$8;
      }
      tmp_2 = tmp_3 === true;
    } else {
      tmp_2 = false;
    }
    if (tmp_2)
      break $l$loop_2;
  }
  var accumulator = $this.behind_1;
  if (!layers.isEmpty_y1axqb_k$()) {
    var iterator = layers.listIterator_70e65o_k$(layers.get_size_woubt6_k$());
    while (iterator.hasPrevious_qh0629_k$()) {
      var tmp0 = iterator.previous_l2dfd5_k$();
      var under = accumulator;
      var colors_0 = tmp0.component1_7eebsc_k$();
      var covers = tmp0.component2_7eebsb_k$();
      var tmp_5;
      if (colors_0 == null) {
        tmp_5 = null;
      } else {
        tmp_5 = under.under_pdvzh1_k$(colors_0, covers);
      }
      var tmp1_elvis_lhs = tmp_5;
      accumulator = tmp1_elvis_lhs == null ? new Backdrop(null) : tmp1_elvis_lhs;
    }
  }
  return accumulator;
}
function painted($this, edge, fill, largest, isGround, isPicture) {
  largest = largest === VOID ? null : largest;
  isGround = isGround === VOID ? true : isGround;
  isPicture = isPicture === VOID ? false : isPicture;
  if ($this.budget_1.get_isSpent_ziid8l_k$())
    return Unit_instance;
  var tmp = edge.outline_1.get_bounds_bj99ku_k$();
  var tmp0_elvis_lhs = edge.halfLine_1;
  var place = within($this.onBitmap_k3t7w2_k$(grown(tmp, tmp0_elvis_lhs == null ? 0.0 : tmp0_elvis_lhs)), $this.visible_1);
  var tmp_0;
  var tmp0 = get_width(place);
  var b = get_height(place);
  if (Math.min(tmp0, b) >= 4.0) {
    var tmp1_elvis_lhs = edge.halfLine_1;
    tmp_0 = (tmp1_elvis_lhs == null ? Infinity : tmp1_elvis_lhs) * $this.get_scale_iyf28x_k$() >= 4.0;
  } else {
    tmp_0 = false;
  }
  var isWide = tmp_0;
  var tmp0_0 = $this.taps_1;
  var destination = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
  var _iterator__ex2g4s = tmp0_0.iterator_jk1svi_k$();
  while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
    var element = _iterator__ex2g4s.next_20eer_k$();
    var tmp_1;
    if (!get_isEmpty(within(element.box_1, place))) {
      var tmp0_1 = get_width(element.box_1);
      var b_0 = get_height(element.box_1);
      var tmp_2 = Math.min(tmp0_1, b_0);
      tmp_1 = tmp_2 <= (largest == null ? Infinity : largest);
    } else {
      tmp_1 = false;
    }
    if (tmp_1) {
      destination.add_utx5q5_k$(element);
    }
  }
  var _iterator__ex2g4s_0 = destination.iterator_jk1svi_k$();
  $l$loop: while (_iterator__ex2g4s_0.hasNext_bitz1p_k$()) {
    var tap = _iterator__ex2g4s_0.next_20eer_k$();
    var tmp_3;
    if (!(edge.halfLine_1 == null)) {
      var tmp_4 = new Point(get_centerX(tap.box_1), get_centerY(tap.box_1));
      var tmp0_2 = get_width(tap.box_1);
      var y = get_height(tap.box_1);
      var tmp$ret$5 = hypot(tmp0_2, y);
      tmp_3 = !painted$isNear($this, edge, tmp_4, tmp$ret$5 / 2 + 1);
    } else {
      tmp_3 = false;
    }
    if (tmp_3)
      continue $l$loop;
    var index = 0;
    var _iterator__ex2g4s_1 = grid(tap.box_1).iterator_jk1svi_k$();
    while (_iterator__ex2g4s_1.hasNext_bitz1p_k$()) {
      var item = _iterator__ex2g4s_1.next_20eer_k$();
      var _unary__edvuaz = index;
      index = _unary__edvuaz + 1 | 0;
      var index_0 = checkIndexOverflow(_unary__edvuaz);
      var this_0 = $this.showing_1;
      var value = this_0.get_wei43m_k$(tap);
      var tmp_5;
      if (value == null) {
        var tmp_6 = 0;
        var tmp_7 = new Float32Array(35);
        while (tmp_6 < 35) {
          tmp_7[tmp_6] = 1.0;
          tmp_6 = tmp_6 + 1 | 0;
        }
        var answer = tmp_7;
        this_0.put_4fpzoq_k$(tap, answer);
        tmp_5 = answer;
      } else {
        tmp_5 = value;
      }
      var _array__4zh2yp = tmp_5;
      var tmp_8 = _array__4zh2yp[index_0];
      var tmp_9 = painted$opacity(place, $this, edge, isWide, fill, item);
      var tmp0_elvis_lhs_0 = $this.fadedWith_1.get_wei43m_k$(tap);
      var a = tmp_9 / (tmp0_elvis_lhs_0 == null ? 1.0 : tmp0_elvis_lhs_0);
      _array__4zh2yp[index_0] = tmp_8 * (1 - Math.min(a, 1.0));
    }
  }
  if (!(largest == null))
    return Unit_instance;
  var index_1 = 0;
  var _iterator__ex2g4s_2 = $this.timers_1.iterator_jk1svi_k$();
  while (_iterator__ex2g4s_2.hasNext_bitz1p_k$()) {
    var item_0 = _iterator__ex2g4s_2.next_20eer_k$();
    var _unary__edvuaz_0 = index_1;
    index_1 = _unary__edvuaz_0 + 1 | 0;
    var index_2 = checkIndexOverflow(_unary__edvuaz_0);
    if (painted$opacity(place, $this, edge, isWide, fill, samples(item_0.box_1).get_c1px32_k$(0)) >= 0.9) {
      $this.hiddenTimers_1.add_utx5q5_k$(index_2);
    }
  }
  if (!isGround || !isWide || $this.budget_1.get_isSpent_ziid8l_k$())
    return Unit_instance;
  var tmp0_3 = $this.grounds_1;
  var element_0 = new Ground(place, edge, fill, $this.alpha_1, $this.clips_1, isPicture);
  tmp0_3.add_utx5q5_k$(element_0);
  var tmp_10;
  var tmp0_4 = $this.middleAndEdges_1;
  var tmp$ret$16;
  $l$block_0: {
    var tmp_11;
    if (isInterface(tmp0_4, Collection)) {
      tmp_11 = tmp0_4.isEmpty_y1axqb_k$();
    } else {
      tmp_11 = false;
    }
    if (tmp_11) {
      tmp$ret$16 = true;
      break $l$block_0;
    }
    var _iterator__ex2g4s_3 = tmp0_4.iterator_jk1svi_k$();
    while (_iterator__ex2g4s_3.hasNext_bitz1p_k$()) {
      var element_1 = _iterator__ex2g4s_3.next_20eer_k$();
      if (!holds(place, element_1)) {
        tmp$ret$16 = false;
        break $l$block_0;
      }
    }
    tmp$ret$16 = true;
  }
  if (tmp$ret$16) {
    var tmp0_5 = $this.middleAndEdges_1;
    var tmp$ret$18;
    $l$block_2: {
      var tmp_12;
      if (isInterface(tmp0_5, Collection)) {
        tmp_12 = tmp0_5.isEmpty_y1axqb_k$();
      } else {
        tmp_12 = false;
      }
      if (tmp_12) {
        tmp$ret$18 = true;
        break $l$block_2;
      }
      var _iterator__ex2g4s_4 = tmp0_5.iterator_jk1svi_k$();
      while (_iterator__ex2g4s_4.hasNext_bitz1p_k$()) {
        var element_2 = _iterator__ex2g4s_4.next_20eer_k$();
        if (!(isShown($this, element_2) && holds_0($this, edge, element_2))) {
          tmp$ret$18 = false;
          break $l$block_2;
        }
      }
      tmp$ret$18 = true;
    }
    tmp_10 = tmp$ret$18;
  } else {
    tmp_10 = false;
  }
  if (tmp_10) {
    var tmp0_6 = $this.middleAndEdges_1;
    var destination_0 = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
    var _iterator__ex2g4s_5 = tmp0_6.iterator_jk1svi_k$();
    while (_iterator__ex2g4s_5.hasNext_bitz1p_k$()) {
      var element_3 = _iterator__ex2g4s_5.next_20eer_k$();
      var tmp0_elvis_lhs_1 = last($this.grounds_1).colorsAt$default_i02wro_k$(listOf(element_3));
      var list = tmp0_elvis_lhs_1 == null ? emptyList() : tmp0_elvis_lhs_1;
      addAll(destination_0, list);
    }
    var destination_1 = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(destination_0, 10));
    var _iterator__ex2g4s_6 = destination_0.iterator_jk1svi_k$();
    while (_iterator__ex2g4s_6.hasNext_bitz1p_k$()) {
      var item_1 = _iterator__ex2g4s_6.next_20eer_k$();
      var tmp$ret$26 = item_1.over_rxx5dy_k$($this.groundColor_1);
      destination_1.add_utx5q5_k$(tmp$ret$26);
    }
    var laid = destination_1;
    var tmp_13 = $this;
    var tmp$ret$27;
    $l$block_3: {
      var iterator = laid.iterator_jk1svi_k$();
      if (!iterator.hasNext_bitz1p_k$()) {
        tmp$ret$27 = null;
        break $l$block_3;
      }
      var index_3 = 1;
      var accumulator = iterator.next_20eer_k$();
      while (iterator.hasNext_bitz1p_k$()) {
        var _unary__edvuaz_1 = index_3;
        index_3 = _unary__edvuaz_1 + 1 | 0;
        var tmp0_7 = checkIndexOverflow(_unary__edvuaz_1);
        var tmp2 = accumulator;
        var next = iterator.next_20eer_k$();
        accumulator = tmp2.mixedWith_wpk6sf_k$(next, 1.0 / (tmp0_7 + 1 | 0));
      }
      tmp$ret$27 = accumulator;
    }
    var tmp2_elvis_lhs = tmp$ret$27;
    tmp_13.groundColor_1 = tmp2_elvis_lhs == null ? $this.groundColor_1 : tmp2_elvis_lhs;
  }
}
function dropSignsAt($this, place) {
  var tmp;
  if ($this.budget_1.spend_w6o5i_k$($this.signs_1.get_size_woubt6_k$() / 4 | 0)) {
    tmp = removeAll($this.signs_1, DrawPass$dropSignsAt$lambda(place));
  } else {
    tmp = false;
  }
  return tmp;
}
function showsIn($this, $receiver, box, before) {
  var part = within($receiver.place_1, box);
  var tmp;
  if (get_isEmpty(part)) {
    tmp = true;
  } else {
    var tmp0 = get_width(part);
    var b = get_height(part);
    var tmp_0 = Math.min(tmp0, b);
    var tmp0_0 = get_width($receiver.place_1);
    var b_0 = get_height($receiver.place_1);
    var b_1 = Math.min(tmp0_0, b_0) / 2;
    tmp = tmp_0 < Math.min(4.0, b_1);
  }
  if (tmp)
    return false;
  var tmp_1 = samples(part);
  var $this$run = grown(within($receiver.place_1, grown(box, 8.0)), $receiver.halo_1 - 0.5);
  var list = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(9);
  var inductionVariable = 0;
  if (inductionVariable < 9)
    do {
      var index = inductionVariable;
      inductionVariable = inductionVariable + 1 | 0;
      var tmp$ret$9 = new Point(x_0($this$run, (index % 3 | 0) / 2.0), y_0($this$run, (index / 3 | 0) / 2.0));
      list.add_utx5q5_k$(tmp$ret$9);
    }
     while (inductionVariable < 9);
  var points = plus_0(tmp_1, list);
  var tmp0_safe_receiver = $receiver.shape_1;
  var tmp1_safe_receiver = tmp0_safe_receiver == null ? null : tmp0_safe_receiver.edge_1;
  var tmp_2;
  if (tmp1_safe_receiver == null) {
    tmp_2 = null;
  } else {
    var tmp_3;
    if ($receiver.halo_1 === 0.0 && tmp1_safe_receiver.back_1.get_isUpright_4qejte_k$()) {
      tmp_3 = tmp1_safe_receiver;
    } else {
      tmp_3 = null;
    }
    tmp_2 = tmp_3;
  }
  var outline = tmp_2;
  var later = $this.grounds_1.subList_xle3r2_k$($receiver.over_1, $this.grounds_1.get_size_woubt6_k$());
  var destination = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
  var _iterator__ex2g4s = points.iterator_jk1svi_k$();
  while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
    var element = _iterator__ex2g4s.next_20eer_k$();
    var tmp0_safe_receiver_0 = $receiver.shape_1;
    var tmp0_elvis_lhs = tmp0_safe_receiver_0 == null ? null : tmp0_safe_receiver_0.clips_1;
    var tmp$ret$15 = tmp0_elvis_lhs == null ? emptyList() : tmp0_elvis_lhs;
    var tmp0_1 = plus_0(tmp$ret$15, listOfNotNull_0(outline));
    var tmp$ret$16;
    $l$block_0: {
      var tmp_4;
      if (isInterface(tmp0_1, Collection)) {
        tmp_4 = tmp0_1.isEmpty_y1axqb_k$();
      } else {
        tmp_4 = false;
      }
      if (tmp_4) {
        tmp$ret$16 = true;
        break $l$block_0;
      }
      var _iterator__ex2g4s_0 = tmp0_1.iterator_jk1svi_k$();
      while (_iterator__ex2g4s_0.hasNext_bitz1p_k$()) {
        var element_0 = _iterator__ex2g4s_0.next_20eer_k$();
        if (!holds_0($this, element_0, element)) {
          tmp$ret$16 = false;
          break $l$block_0;
        }
      }
      tmp$ret$16 = true;
    }
    if (tmp$ret$16) {
      destination.add_utx5q5_k$(element);
    }
  }
  var tmp_5;
  if (destination.isEmpty_y1axqb_k$()) {
    tmp_5 = points;
  } else {
    tmp_5 = destination;
  }
  var tmp0_2 = tmp_5;
  var tmp$ret$20;
  $l$block_2: {
    var tmp_6;
    if (isInterface(tmp0_2, Collection)) {
      tmp_6 = tmp0_2.isEmpty_y1axqb_k$();
    } else {
      tmp_6 = false;
    }
    if (tmp_6) {
      tmp$ret$20 = true;
      break $l$block_2;
    }
    var _iterator__ex2g4s_1 = tmp0_2.iterator_jk1svi_k$();
    while (_iterator__ex2g4s_1.hasNext_bitz1p_k$()) {
      var element_1 = _iterator__ex2g4s_1.next_20eer_k$();
      if (!showsIn$isHidden($this, later, $receiver, element_1)) {
        tmp$ret$20 = false;
        break $l$block_2;
      }
    }
    tmp$ret$20 = true;
  }
  if (tmp$ret$20)
    return false;
  var tmp2_safe_receiver = $receiver.shape_1;
  var tmp3_elvis_lhs = tmp2_safe_receiver == null ? null : tmp2_safe_receiver.colorsAt$default_i02wro_k$(samples(part));
  var tmp_7;
  if (tmp3_elvis_lhs == null) {
    return true;
  } else {
    tmp_7 = tmp3_elvis_lhs;
  }
  var colors = tmp_7;
  var tmp4_safe_receiver = $receiver.shape_1;
  var tmp0_elvis_lhs_0 = tmp4_safe_receiver == null ? null : tmp4_safe_receiver.clips_1;
  var tmp$ret$22 = tmp0_elvis_lhs_0 == null ? emptyList() : tmp0_elvis_lhs_0;
  var $this$run_0 = backdrop($this, part, before, true, VOID, tmp$ret$22);
  var tmp_8;
  if (!($this$run_0.grounds_1 == null) && $this$run_0.partialLayers_1.isEmpty_y1axqb_k$()) {
    var tmp$ret$25;
    $l$block_6: {
      var tmp_9;
      if (isInterface(colors, Collection)) {
        tmp_9 = colors.isEmpty_y1axqb_k$();
      } else {
        tmp_9 = false;
      }
      if (tmp_9) {
        tmp$ret$25 = true;
        break $l$block_6;
      }
      var _iterator__ex2g4s_2 = colors.iterator_jk1svi_k$();
      while (_iterator__ex2g4s_2.hasNext_bitz1p_k$()) {
        var element_2 = _iterator__ex2g4s_2.next_20eer_k$();
        var tmp0_3 = $this$run_0.grounds_1;
        var tmp$ret$27;
        $l$block_5: {
          var tmp_10;
          if (isInterface(tmp0_3, Collection)) {
            tmp_10 = tmp0_3.isEmpty_y1axqb_k$();
          } else {
            tmp_10 = false;
          }
          if (tmp_10) {
            tmp$ret$27 = true;
            break $l$block_5;
          }
          var _iterator__ex2g4s_3 = tmp0_3.iterator_jk1svi_k$();
          while (_iterator__ex2g4s_3.hasNext_bitz1p_k$()) {
            var element_3 = _iterator__ex2g4s_3.next_20eer_k$();
            var $this$run_1 = element_2.over_rxx5dy_k$(element_3);
            if (!($this$run_1.ratioTo_2pdqic_k$(element_3) < 1.05 && $this$run_1.distanceTo_v7rnre_k$(element_3) < 0.06)) {
              tmp$ret$27 = false;
              break $l$block_5;
            }
          }
          tmp$ret$27 = true;
        }
        if (!tmp$ret$27) {
          tmp$ret$25 = false;
          break $l$block_6;
        }
      }
      tmp$ret$25 = true;
    }
    tmp_8 = tmp$ret$25;
  } else {
    tmp_8 = false;
  }
  return !tmp_8;
}
function isAtOffer($this, timer, blank) {
  var tmp0_safe_receiver = $this.offer_1;
  var tmp1_safe_receiver = tmp0_safe_receiver == null ? null : within(tmp0_safe_receiver, timer.copy$default_6ytg3d_k$(VOID, timer.top_1 + blank, VOID, timer.bottom_1 - blank));
  return (tmp1_safe_receiver == null ? null : get_isEmpty(tmp1_safe_receiver)) === false;
}
function isFlat($this, glyph) {
  var tmp = get_width(glyph) * get_height(glyph) * $this.get_scale_iyf28x_k$() * $this.get_scale_iyf28x_k$();
  var tmp_0 = 4.0 / 2;
  var $this$run = $this.onBitmap_k3t7w2_k$(glyph);
  var tmp0 = get_width($this$run);
  var b = get_height($this$run);
  return tmp < tmp_0 * Math.max(tmp0, b);
}
function add_0($this, op, box, inked, glyph) {
  inked = inked === VOID ? box : inked;
  glyph = glyph === VOID ? null : glyph;
  var this_0 = $this.isNextStretched_1;
  $this.isNextStretched_1 = false;
  var isStretched = this_0;
  if (!isFinite(get_width(box) + get_height(box)))
    return Unit_instance;
  var place = $this.onBitmap_k3t7w2_k$(box);
  if (!$this.budget_1.spend_w6o5i_k$(cost($this, place)) || (!$this.isSoft_1 && get_isEmpty(within(grown(place, 1.0), $this.visible_1))))
    return Unit_instance;
  var tmp = $this;
  var tmp0_safe_receiver = $this.reach_1;
  var tmp1_elvis_lhs = tmp0_safe_receiver == null ? null : with_0(tmp0_safe_receiver, place);
  tmp.reach_1 = tmp1_elvis_lhs == null ? place : tmp1_elvis_lhs;
  $this.ops_1.add_utx5q5_k$(op);
  var tmp_0;
  if (op instanceof Text) {
    tmp_0 = true;
  } else {
    tmp_0 = op instanceof Icon;
  }
  if (tmp_0) {
    dropSignsAt($this, $this.onBitmap_k3t7w2_k$(inked));
  }
  var tmp2_safe_receiver = op instanceof Shape ? op : null;
  var tmp3_elvis_lhs = tmp2_safe_receiver == null ? null : tmp2_safe_receiver.fill_1;
  var tmp_1;
  if (tmp3_elvis_lhs == null) {
    var tmp4_safe_receiver = op instanceof Text ? op : null;
    tmp_1 = tmp4_safe_receiver == null ? null : tmp4_safe_receiver.fill_1;
  } else {
    tmp_1 = tmp3_elvis_lhs;
  }
  var tmp5_elvis_lhs = tmp_1;
  var tmp_2;
  if (tmp5_elvis_lhs == null) {
    var tmp6_safe_receiver = op instanceof Icon ? op : null;
    tmp_2 = tmp6_safe_receiver == null ? null : tmp6_safe_receiver.fill_1;
  } else {
    tmp_2 = tmp5_elvis_lhs;
  }
  var fill = tmp_2;
  var seen = within(place, $this.visible_1);
  var tmp_3;
  var tmp_4;
  if (!get_isEmpty(seen)) {
    var tmp_5;
    if (glyph == null) {
      tmp_5 = null;
    } else {
      tmp_5 = isFlat($this, glyph);
    }
    tmp_4 = !(tmp_5 === true);
  } else {
    tmp_4 = false;
  }
  if (tmp_4) {
    var tmp0 = get_width(seen);
    var b = get_height(seen);
    var tmp_6 = Math.max(tmp0, b);
    var b_0 = $this.blur_1;
    tmp_3 = tmp_6 >= Math.max(4.0, b_0);
  } else {
    tmp_3 = false;
  }
  var isLarge = tmp_3;
  var tmp_7;
  var tmp_8;
  var tmp_9;
  if (!isLarge) {
    tmp_9 = true;
  } else {
    var tmp9_safe_receiver = fill == null ? null : get_alphas(fill);
    var tmp10_elvis_lhs = tmp9_safe_receiver == null ? null : max_0(tmp9_safe_receiver);
    tmp_9 = !isStrong($this, tmp10_elvis_lhs == null ? 1.0 : tmp10_elvis_lhs);
  }
  if (tmp_9) {
    tmp_8 = true;
  } else {
    var tmp11_safe_receiver = op instanceof Text ? op : null;
    var tmp12_safe_receiver = tmp11_safe_receiver == null ? null : tmp11_safe_receiver.text_1;
    var tmp_10;
    if (tmp12_safe_receiver == null) {
      tmp_10 = null;
    } else {
      var tmp$ret$7;
      $l$block: {
        var inductionVariable = 0;
        while (inductionVariable < charSequenceLength(tmp12_safe_receiver)) {
          var element = charSequenceGet(tmp12_safe_receiver, inductionVariable);
          inductionVariable = inductionVariable + 1 | 0;
          if (isInk(element)) {
            tmp$ret$7 = true;
            break $l$block;
          }
        }
        tmp$ret$7 = false;
      }
      tmp_10 = tmp$ret$7;
    }
    tmp_8 = tmp_10 === false;
  }
  if (tmp_8) {
    tmp_7 = true;
  } else {
    var tmp0_0 = samples(seen);
    var tmp$ret$9;
    $l$block_1: {
      var tmp_11;
      if (isInterface(tmp0_0, Collection)) {
        tmp_11 = tmp0_0.isEmpty_y1axqb_k$();
      } else {
        tmp_11 = false;
      }
      if (tmp_11) {
        tmp$ret$9 = true;
        break $l$block_1;
      }
      var _iterator__ex2g4s = tmp0_0.iterator_jk1svi_k$();
      while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
        var element_0 = _iterator__ex2g4s.next_20eer_k$();
        if (isShown($this, element_0)) {
          tmp$ret$9 = false;
          break $l$block_1;
        }
      }
      tmp$ret$9 = true;
    }
    tmp_7 = tmp$ret$9;
  }
  if (tmp_7)
    return Unit_instance;
  var tmp0_1 = $this.marked_1;
  var element_1 = new Mark(within($this.onBitmap_k3t7w2_k$(inked), $this.visible_1), $this.grounds_1.get_size_woubt6_k$(), $this.blur_1, isStretched);
  tmp0_1.add_utx5q5_k$(element_1);
  var tmp13_safe_receiver = $this.list_1;
  if (tmp13_safe_receiver == null)
    null;
  else {
    var tmp_12;
    var tmp0_safe_receiver_0 = op instanceof Shape ? op : null;
    var tmp1_safe_receiver = tmp0_safe_receiver_0 == null ? null : tmp0_safe_receiver_0.stroke_1;
    var tmp2_elvis_lhs = tmp1_safe_receiver == null ? null : tmp1_safe_receiver.width_1;
    if ((tmp2_elvis_lhs == null ? Infinity : tmp2_elvis_lhs) > 16.0) {
      var tmp3_safe_receiver = op instanceof Text ? op : null;
      var tmp4_safe_receiver_0 = tmp3_safe_receiver == null ? null : tmp3_safe_receiver.font_1;
      var tmp5_elvis_lhs_0 = tmp4_safe_receiver_0 == null ? null : tmp4_safe_receiver_0.size_1;
      tmp_12 = liesUnder(grown(seen, -(tmp5_elvis_lhs_0 == null ? 0.0 : tmp5_elvis_lhs_0) / 2 * $this.get_scale_iyf28x_k$()), tmp13_safe_receiver.box_1);
    } else {
      tmp_12 = false;
    }
    if (tmp_12) {
      tmp13_safe_receiver.isHidden_1 = true;
    }
  }
}
function cost($this, place) {
  var painted = within(place, grown($this.bounds_1, $this.isSoft_1 ? 200.0 : 0.0));
  return (8 + ($this.taps_1.get_size_woubt6_k$() / 4 | 0) | 0) + (get_isEmpty(painted) ? 0 : numberToInt(get_width(painted) * get_height(painted) / 100)) | 0;
}
function soft($this, effect, draw, reachOf) {
  var before = $this.isSoft_1;
  $this.isSoft_1 = true;
  layer($this, draw, VOID, reachOf, DrawPass$soft$lambda(effect));
  $this.isSoft_1 = before;
}
function layer($this, draw, reachOf, reachAfter, effect) {
  var tmp;
  if (reachOf === VOID) {
    tmp = DrawPass$layer$lambda;
  } else {
    tmp = reachOf;
  }
  reachOf = tmp;
  var tmp_0;
  if (reachAfter === VOID) {
    tmp_0 = DrawPass$layer$lambda_0;
  } else {
    tmp_0 = reachAfter;
  }
  reachAfter = tmp_0;
  var _destruct__k2r9zo = to($this.ops_1, $this.reach_1);
  var opsBefore = _destruct__k2r9zo.component1_7eebsc_k$();
  var reachBefore = _destruct__k2r9zo.component2_7eebsb_k$();
  var tmp_1 = $this;
  tmp_1.ops_1 = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
  $this.reach_1 = null;
  draw();
  var tmp_2 = $this.ops_1;
  var tmp0_safe_receiver = $this.reach_1;
  var tmp_3;
  if (tmp0_safe_receiver == null) {
    tmp_3 = null;
  } else {
    tmp_3 = reachOf(tmp0_safe_receiver);
  }
  var _destruct__k2r9zo_0 = to(tmp_2, tmp_3);
  var parts = _destruct__k2r9zo_0.component1_7eebsc_k$();
  var inner = _destruct__k2r9zo_0.component2_7eebsb_k$();
  $this.ops_1 = opsBefore;
  $this.reach_1 = reachBefore;
  if (inner == null || inner.right_1 < inner.left_1 || inner.bottom_1 < inner.top_1)
    return Unit_instance;
  var tmp0 = $this.ops_1;
  var element = new Layer(effect(), parts, inner);
  tmp0.add_utx5q5_k$(element);
  var tmp_4 = $this;
  var it = reachAfter(inner);
  var tmp1_elvis_lhs = reachBefore == null ? null : with_0(reachBefore, it);
  tmp_4.reach_1 = tmp1_elvis_lhs == null ? it : tmp1_elvis_lhs;
}
function radii($this, kind, box) {
  var tmp0 = get_width(box);
  var b = get_height(box);
  var b_0 = Math.min(tmp0, b);
  var side = Math.max(0.0, b_0);
  var tmp;
  if (kind instanceof Rounded_0) {
    var this_0 = kind.corners_1;
    var destination = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(this_0, 10));
    var _iterator__ex2g4s = this_0.iterator_jk1svi_k$();
    while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
      var item = _iterator__ex2g4s.next_20eer_k$();
      var tmp$ret$4 = item.isShare_1 ? item.size_1 * side : item.size_1;
      destination.add_utx5q5_k$(tmp$ret$4);
    }
    tmp = destination;
  } else {
    if (equals(kind, Concentric_instance)) {
      var place = $this.onBitmap_k3t7w2_k$(box);
      var tmp0_0 = place.left_1 - $this.bounds_1.left_1;
      var b_1 = $this.bounds_1.right_1 - place.right_1;
      var tmp0_1 = Math.min(tmp0_0, b_1);
      var tmp0_2 = place.top_1 - $this.bounds_1.top_1;
      var b_2 = $this.bounds_1.bottom_1 - place.bottom_1;
      var b_3 = Math.min(tmp0_2, b_2);
      var inset = Math.max(tmp0_1, b_3);
      var list = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(4);
      var inductionVariable = 0;
      if (inductionVariable < 4)
        do {
          var index = inductionVariable;
          inductionVariable = inductionVariable + 1 | 0;
          var tmp_0;
          if ($this.widgetCorner_1 == null || $this.get_scale_iyf28x_k$() <= 0) {
            tmp_0 = 8.0;
          } else {
            var b_4 = ($this.widgetCorner_1 - inset) / $this.get_scale_iyf28x_k$();
            tmp_0 = Math.max(8.0, b_4);
          }
          var tmp$ret$12 = tmp_0;
          list.add_utx5q5_k$(tmp$ret$12);
        }
         while (inductionVariable < 4);
      tmp = list;
    } else {
      noWhenBranchMatchedException();
    }
  }
  var wanted = tmp;
  return listOf_0([radii$fitted(wanted, side, 0, 3), radii$fitted(wanted, side, 1, 2), radii$fitted(wanted, side, 2, 1), radii$fitted(wanted, side, 3, 0)]);
}
function noteNeighbor$isBeside(_this__u8e3s4, line) {
  var tmp;
  var tmp0 = _this__u8e3s4.bottom_1;
  var b = line.bottom_1;
  var tmp_0 = Math.min(tmp0, b);
  var tmp0_0 = _this__u8e3s4.top_1;
  var b_0 = line.top_1;
  if (tmp_0 - Math.max(tmp0_0, b_0) > 2.0) {
    var tmp0_1 = _this__u8e3s4.left_1 - line.right_1;
    var b_1 = line.left_1 - _this__u8e3s4.right_1;
    tmp = Math.max(tmp0_1, b_1) < 2.5;
  } else {
    tmp = false;
  }
  return tmp;
}
function goingOnBelow$color(this$0, strip, y) {
  var this_0 = numberRangeToNumber(0, 16);
  var destination = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(this_0, 10));
  var inductionVariable = this_0.first_1;
  var last = this_0.last_1;
  if (inductionVariable <= last)
    do {
      var item = inductionVariable;
      inductionVariable = inductionVariable + 1 | 0;
      var it = item;
      var tmp$ret$2 = backdrop(this$0, strip, VOID, VOID, listOf(new Point(x_0(grown(strip, -1.0), it / 16.0), y))).grounds_1;
      destination.add_utx5q5_k$(tmp$ret$2);
    }
     while (!(item === last));
  var tmp0_safe_receiver = singleOrNull(distinct(destination));
  return tmp0_safe_receiver == null ? null : singleOrNull(tmp0_safe_receiver);
}
function DrawPass$markPaints$lambda($known, this$0, $place, $backdrops) {
  return (paint) => {
    var this_0 = $known;
    var value = this_0.get_wei43m_k$(paint);
    var tmp;
    if (value == null) {
      var this_1 = this$0.fill$default_c2reza_k$(paint, $place);
      var tmp_0;
      if (this$0.budget_1.spend_w6o5i_k$(8) && max_0(get_alphas(this_1)) >= 0.1) {
        tmp_0 = this_1;
      } else {
        tmp_0 = null;
      }
      var tmp0_safe_receiver = tmp_0;
      var tmp_1;
      if (tmp0_safe_receiver == null) {
        tmp_1 = null;
      } else {
        tmp_1 = stronger(this$0, tmp0_safe_receiver, $place, $backdrops, 1.25);
      }
      var tmp1_safe_receiver = tmp_1;
      var tmp_2;
      if (tmp1_safe_receiver == null) {
        tmp_2 = null;
      } else {
        tmp_2 = get_paint(new Fixed(tmp1_safe_receiver));
      }
      var tmp2_elvis_lhs = tmp_2;
      var answer = tmp2_elvis_lhs == null ? paint : tmp2_elvis_lhs;
      this_0.put_4fpzoq_k$(paint, answer);
      tmp = answer;
    } else {
      tmp = value;
    }
    return tmp;
  };
}
function painted$isNear(this$0, $edge, point, slack) {
  var tmp0_elvis_lhs = $edge.halfLine_1;
  return holds_0(this$0, new Edge($edge.outline_1, $edge.back_1, (tmp0_elvis_lhs == null ? 0.0 : tmp0_elvis_lhs) + slack / this$0.get_scale_iyf28x_k$()), point);
}
function painted$opacity(place, this$0, $edge, isWide, $fill, point) {
  var tmp;
  if (holds(grown(place, 1.0), point) && isShown(this$0, point) && (holds_0(this$0, $edge, point) || (isWide && painted$isNear(this$0, $edge, point, 1.0)))) {
    var tmp_0 = this$0.alpha_1 / this$0.pale_1;
    var tmp_1;
    if ($fill == null) {
      tmp_1 = null;
    } else {
      var tmp0_safe_receiver = colorAt($fill, $edge.back_1.map_bruy38_k$(point));
      var tmp1_safe_receiver = tmp0_safe_receiver == null ? null : tmp0_safe_receiver.alpha_1;
      var tmp2_elvis_lhs = tmp1_safe_receiver == null ? null : tmp1_safe_receiver;
      tmp_1 = tmp2_elvis_lhs == null ? max_0(get_alphas($fill)) : tmp2_elvis_lhs;
    }
    var tmp1_elvis_lhs = tmp_1;
    tmp = tmp_0 * (tmp1_elvis_lhs == null ? 1.0 : tmp1_elvis_lhs);
  } else {
    tmp = 0.0;
  }
  return tmp;
}
function DrawPass$dropSignsAt$lambda($place) {
  return (sign) => {
    var isCovered = !get_isEmpty(within(sign.place_1, $place));
    var tmp;
    if (isCovered) {
      sign.among_1.remove_cedx0m_k$(sign.op_1);
      tmp = Unit_instance;
    }
    return isCovered;
  };
}
function DrawPass$transformed$lambda($by) {
  return () => new Transform($by);
}
function DrawPass$clipped$lambda(this$0) {
  return (it) => within(it, this$0.visible_1);
}
function DrawPass$clipped$lambda_0($outline) {
  return () => new Clip($outline);
}
function DrawPass$faded$lambda($by) {
  return () => new Fade($by);
}
function DrawPass$paled$lambda(this$0, $by, $draw) {
  return () => {
    var before = this$0.pale_1;
    this$0.pale_1 = this$0.pale_1 * $by;
    $draw();
    this$0.pale_1 = before;
    return Unit_instance;
  };
}
function DrawPass$shadowed$lambda($effect) {
  return (it) => with_0(it, Companion_instance_18.moved_51y92r_k$($effect.x_1, $effect.y_1).map_f9vb5w_k$(grown(it, 3 * $effect.radius_1)));
}
function DrawPass$blurred$lambda($radius, this$0) {
  return (it) => grown(it, 3 * $radius * this$0.get_scale_iyf28x_k$());
}
function DrawPass$tap$lambda($words) {
  return (inner) => {
    var tmp0 = $words;
    var tmp$ret$0;
    $l$block_1: {
      var tmp;
      if (isInterface(tmp0, Collection)) {
        tmp = tmp0.isEmpty_y1axqb_k$();
      } else {
        tmp = false;
      }
      if (tmp) {
        tmp$ret$0 = false;
        break $l$block_1;
      }
      var _iterator__ex2g4s = tmp0.iterator_jk1svi_k$();
      while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
        var element = _iterator__ex2g4s.next_20eer_k$();
        var tmp_0;
        if (element.isText_1) {
          var tmp0_0 = samples(element.box_1);
          var tmp2_count_this = inner.box_1;
          var tmp$ret$2;
          $l$block_0: {
            var tmp_1;
            if (isInterface(tmp0_0, Collection)) {
              tmp_1 = tmp0_0.isEmpty_y1axqb_k$();
            } else {
              tmp_1 = false;
            }
            if (tmp_1) {
              tmp$ret$2 = 0;
              break $l$block_0;
            }
            var count = 0;
            var _iterator__ex2g4s_0 = tmp0_0.iterator_jk1svi_k$();
            while (_iterator__ex2g4s_0.hasNext_bitz1p_k$()) {
              var element_0 = _iterator__ex2g4s_0.next_20eer_k$();
              if (holds(tmp2_count_this, element_0)) {
                count = count + 1 | 0;
                checkCountOverflow(count);
              }
            }
            tmp$ret$2 = count;
          }
          tmp_0 = tmp$ret$2 > 4;
        } else {
          tmp_0 = false;
        }
        if (tmp_0) {
          tmp$ret$0 = true;
          break $l$block_1;
        }
      }
      tmp$ret$0 = false;
    }
    return tmp$ret$0;
  };
}
function showsIn$isHidden(this$0, later, $this_showsIn, point) {
  var tmp;
  if (this$0.budget_1.spend_w6o5i_k$(later.get_size_woubt6_k$() / 4 | 0)) {
    var tmp$ret$0;
    $l$block_4: {
      var tmp_0;
      if (isInterface(later, Collection)) {
        tmp_0 = later.isEmpty_y1axqb_k$();
      } else {
        tmp_0 = false;
      }
      if (tmp_0) {
        tmp$ret$0 = false;
        break $l$block_4;
      }
      var _iterator__ex2g4s = later.iterator_jk1svi_k$();
      while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
        var element = _iterator__ex2g4s.next_20eer_k$();
        var tmp_1;
        var tmp_2;
        var tmp_3;
        var tmp_4;
        var tmp0_safe_receiver = $this_showsIn.shape_1;
        if (!(element.edge_1 === (tmp0_safe_receiver == null ? null : tmp0_safe_receiver.edge_1))) {
          tmp_4 = !element.isPicture_1;
        } else {
          tmp_4 = false;
        }
        if (tmp_4) {
          tmp_3 = holds(element.place_1, point);
        } else {
          tmp_3 = false;
        }
        if (tmp_3) {
          var tmp0 = plus(element.clips_1, element.edge_1);
          var tmp$ret$2;
          $l$block_1: {
            var tmp_5;
            if (isInterface(tmp0, Collection)) {
              tmp_5 = tmp0.isEmpty_y1axqb_k$();
            } else {
              tmp_5 = false;
            }
            if (tmp_5) {
              tmp$ret$2 = true;
              break $l$block_1;
            }
            var _iterator__ex2g4s_0 = tmp0.iterator_jk1svi_k$();
            while (_iterator__ex2g4s_0.hasNext_bitz1p_k$()) {
              var element_0 = _iterator__ex2g4s_0.next_20eer_k$();
              if (!holds_0(this$0, element_0, point)) {
                tmp$ret$2 = false;
                break $l$block_1;
              }
            }
            tmp$ret$2 = true;
          }
          tmp_2 = tmp$ret$2;
        } else {
          tmp_2 = false;
        }
        if (tmp_2) {
          var tmp1_safe_receiver = element.colorsAt_qeo4eo_k$(listOf(point), true);
          var tmp_6;
          if (tmp1_safe_receiver == null) {
            tmp_6 = null;
          } else {
            var tmp$ret$4;
            $l$block_3: {
              var tmp_7;
              if (isInterface(tmp1_safe_receiver, Collection)) {
                tmp_7 = tmp1_safe_receiver.isEmpty_y1axqb_k$();
              } else {
                tmp_7 = false;
              }
              if (tmp_7) {
                tmp$ret$4 = true;
                break $l$block_3;
              }
              var _iterator__ex2g4s_1 = tmp1_safe_receiver.iterator_jk1svi_k$();
              while (_iterator__ex2g4s_1.hasNext_bitz1p_k$()) {
                var element_1 = _iterator__ex2g4s_1.next_20eer_k$();
                if (!(element_1.alpha_1 > 0.98)) {
                  tmp$ret$4 = false;
                  break $l$block_3;
                }
              }
              tmp$ret$4 = true;
            }
            tmp_6 = tmp$ret$4;
          }
          tmp_1 = tmp_6 === true;
        } else {
          tmp_1 = false;
        }
        if (tmp_1) {
          tmp$ret$0 = true;
          break $l$block_4;
        }
      }
      tmp$ret$0 = false;
    }
    tmp = tmp$ret$0;
  } else {
    tmp = false;
  }
  return tmp;
}
function DrawPass$scroll$row$lambda($part, $row) {
  return () => {
    $part.draw_1($row, 0.0, 0.0);
    return Unit_instance;
  };
}
function scroll$row(this$0, $box, by, ground, part) {
  var this_0 = new DrawPass(this$0.scheme_1, new Box(0.0, 0.0, get_width($box) * by, part.height_1 * by), null, this$0.budget_1, ground, this$0.controlFills_1, VOID, VOID, this$0.growthBudget_1, this$0.isContrastRaised_1);
  this_0.timersBefore_1 = this$0.timersBefore_1 + this$0.timers_1.get_size_woubt6_k$() | 0;
  var tmp = Companion_instance_18.scaled$default_7msbkm_k$(by);
  this_0.transformed_21mzru_k$(tmp, DrawPass$scroll$row$lambda(part, this_0));
  return this_0;
}
function DrawPass$scroll$lambda($more, this$0, $box, $by, $ground) {
  return (it) => scroll$row(this$0, $box, $by, $ground, $more(it));
}
function DrawPass$soft$lambda($effect) {
  return () => $effect;
}
function DrawPass$layer$lambda(it) {
  return it;
}
function DrawPass$layer$lambda_0(it) {
  return it;
}
function radii$fitted(wanted, side, corner, other) {
  var tmp = wanted.get_c1px32_k$(corner);
  var a = wanted.get_c1px32_k$(corner) + wanted.get_c1px32_k$(other);
  var b = side / Math.max(a, 1.0E-6);
  return tmp * Math.min(1.0, b);
}
function get_alphas(_this__u8e3s4) {
  var this_0 = _this__u8e3s4.get_colors_c05661_k$();
  var destination = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(this_0, 10));
  var _iterator__ex2g4s = this_0.iterator_jk1svi_k$();
  while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
    var item = _iterator__ex2g4s.next_20eer_k$();
    var tmp$ret$2 = (item >>> 24 | 0) / 255.0;
    destination.add_utx5q5_k$(tmp$ret$2);
  }
  var tmp;
  if (destination.isEmpty_y1axqb_k$()) {
    tmp = listOf(0.0);
  } else {
    tmp = destination;
  }
  return tmp;
}
function grid(_this__u8e3s4) {
  var list = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(35);
  var inductionVariable = 0;
  if (inductionVariable < 35)
    do {
      var index = inductionVariable;
      inductionVariable = inductionVariable + 1 | 0;
      var tmp$ret$4 = new Point(x_0(_this__u8e3s4, ((index % 7 | 0) + 0.5) / 7), y_0(_this__u8e3s4, ((index / 7 | 0) + 0.5) / 5));
      list.add_utx5q5_k$(tmp$ret$4);
    }
     while (inductionVariable < 35);
  return list;
}
function colorsIn(_this__u8e3s4, box) {
  var tmp;
  if (_this__u8e3s4 instanceof Solid) {
    tmp = listOf(Companion_getInstance_25().ofArgb_tr0i8b_k$(_this__u8e3s4.color_1));
  } else {
    var tmp0 = samples(box);
    var destination = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
    var _iterator__ex2g4s = tmp0.iterator_jk1svi_k$();
    while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
      var element = _iterator__ex2g4s.next_20eer_k$();
      var tmp0_safe_receiver = colorAt(_this__u8e3s4, element);
      if (tmp0_safe_receiver == null)
        null;
      else {
        destination.add_utx5q5_k$(tmp0_safe_receiver);
      }
    }
    var tmp_0;
    if (destination.isEmpty_y1axqb_k$()) {
      var tmp0_0 = _this__u8e3s4.get_colors_c05661_k$();
      var tmp2_map_this = Companion_getInstance_25();
      var destination_0 = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(tmp0_0, 10));
      var _iterator__ex2g4s_0 = tmp0_0.iterator_jk1svi_k$();
      while (_iterator__ex2g4s_0.hasNext_bitz1p_k$()) {
        var item = _iterator__ex2g4s_0.next_20eer_k$();
        var tmp$ret$11 = tmp2_map_this.ofArgb_tr0i8b_k$(item);
        destination_0.add_utx5q5_k$(tmp$ret$11);
      }
      tmp_0 = destination_0;
    } else {
      tmp_0 = destination;
    }
    tmp = tmp_0;
  }
  return tmp;
}
function colorAt(_this__u8e3s4, point) {
  var tmp;
  if (_this__u8e3s4 instanceof Solid) {
    return Companion_getInstance_25().ofArgb_tr0i8b_k$(_this__u8e3s4.color_1);
  } else {
    if (_this__u8e3s4 instanceof Linear) {
      var tmp_0 = (point.x_1 - _this__u8e3s4.fromX_1) * (_this__u8e3s4.toX_1 - _this__u8e3s4.fromX_1) + (point.y_1 - _this__u8e3s4.fromY_1) * (_this__u8e3s4.toY_1 - _this__u8e3s4.fromY_1);
      var a = (_this__u8e3s4.toX_1 - _this__u8e3s4.fromX_1) * (_this__u8e3s4.toX_1 - _this__u8e3s4.fromX_1) + (_this__u8e3s4.toY_1 - _this__u8e3s4.fromY_1) * (_this__u8e3s4.toY_1 - _this__u8e3s4.fromY_1);
      var tmp$ret$0 = Math.max(a, 1.0E-9);
      tmp = to(tmp_0 / tmp$ret$0, _this__u8e3s4.places_1);
    } else {
      if (_this__u8e3s4 instanceof Radial) {
        var tmp0 = point.x_1 - _this__u8e3s4.x_1;
        var y = point.y_1 - _this__u8e3s4.y_1;
        var tmp$ret$1 = hypot(tmp0, y);
        tmp = to(tmp$ret$1 / _this__u8e3s4.radius_1, _this__u8e3s4.places_1);
      } else {
        if (_this__u8e3s4 instanceof Sweep) {
          var tmp0_0 = point.y_1 - _this__u8e3s4.y_1;
          var x = point.x_1 - _this__u8e3s4.x_1;
          var tmp$ret$2 = Math.atan2(tmp0_0, x);
          tmp = to((tmp$ret$2 / (2 * 3.141592653589793) + 1) % 1, _this__u8e3s4.places_1);
        } else {
          if (_this__u8e3s4 instanceof Mesh) {
            return null;
          } else {
            noWhenBranchMatchedException();
          }
        }
      }
    }
  }
  var _destruct__k2r9zo = tmp;
  var share = _destruct__k2r9zo.component1_7eebsc_k$();
  var places = _destruct__k2r9zo.component2_7eebsb_k$();
  var tmp$ret$3;
  $l$block: {
    var index = 0;
    var _iterator__ex2g4s = places.iterator_jk1svi_k$();
    while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
      var item = _iterator__ex2g4s.next_20eer_k$();
      if (item >= share) {
        tmp$ret$3 = index;
        break $l$block;
      }
      index = index + 1 | 0;
    }
    tmp$ret$3 = -1;
  }
  var next = tmp$ret$3;
  if (next <= 0)
    return Companion_getInstance_25().ofArgb_tr0i8b_k$(next === 0 ? first(_this__u8e3s4.get_colors_c05661_k$()) : last(_this__u8e3s4.get_colors_c05661_k$()));
  var _destruct__k2r9zo_0 = to(Companion_getInstance_25().ofArgb_tr0i8b_k$(_this__u8e3s4.get_colors_c05661_k$().get_c1px32_k$(next - 1 | 0)), Companion_getInstance_25().ofArgb_tr0i8b_k$(_this__u8e3s4.get_colors_c05661_k$().get_c1px32_k$(next)));
  var from = _destruct__k2r9zo_0.component1_7eebsc_k$();
  var to_0 = _destruct__k2r9zo_0.component2_7eebsb_k$();
  var tmp_1 = share - places.get_c1px32_k$(next - 1 | 0);
  var a_0 = places.get_c1px32_k$(next) - places.get_c1px32_k$(next - 1 | 0);
  var way = tmp_1 / Math.max(a_0, 1.0E-9);
  return from.mixedWith_wpk6sf_k$(to_0, way).copy$default_dejjbp_k$(VOID, VOID, VOID, from.alpha_1 + (to_0.alpha_1 - from.alpha_1) * way);
}
function isInk(_this__u8e3s4) {
  return !isWhitespace(_this__u8e3s4) && !get_category(_this__u8e3s4).equals(CharCategory_FORMAT_getInstance()) && !get_category(_this__u8e3s4).equals(CharCategory_CONTROL_getInstance()) && !get_category(_this__u8e3s4).equals(CharCategory_NON_SPACING_MARK_getInstance()) && !contains_3('\u115F\u1160\u2800\u3164\uFFA0', _this__u8e3s4);
}
function liesUnder(_this__u8e3s4, rows) {
  var it = within(_this__u8e3s4, rows);
  var tmp0 = get_width(it);
  var b = get_height(it);
  var tmp = Math.min(tmp0, b);
  var tmp0_0 = get_width(_this__u8e3s4);
  var b_0 = get_height(_this__u8e3s4);
  var b_1 = Math.min(tmp0_0, b_0) / 2;
  return tmp > Math.min(16.0, b_1);
}
function joined$lambda(it) {
  return it.words_1;
}
var Companion_instance_19;
function Companion_getInstance_19() {
  return Companion_instance_19;
}
function Inherited$named$ref(p0) {
  return constructCallableReference((p0_0) => p0.named_kusfvj_k$(p0_0), 1, 0, 4, 'named', [p0]);
}
function inside$plain(_this__u8e3s4, value) {
  var tmp0_safe_receiver = _this__u8e3s4.color_98f464_k$(value);
  var tmp;
  if (tmp0_safe_receiver == null) {
    tmp = null;
  } else {
    tmp = new LightAndDark(new Fixed(tmp0_safe_receiver.resolved_vh8dcc_k$(Scheme_Light_getInstance())), new Fixed(tmp0_safe_receiver.resolved_vh8dcc_k$(Scheme_Dark_getInstance())));
  }
  return tmp;
}
function LayoutServices$_init_$lambda_ttj4v1(_unused_var__etf5q3, _unused_var__etf5q3_0, view) {
  return view;
}
function LayoutServices$_init_$lambda_ttj4v1_0(sp, by) {
  return sp * by;
}
function list(_this__u8e3s4, node, items, viewport, inside, request) {
  var _destruct__k2r9zo = to(node.props_1, inside.isRightToLeft_1);
  var props = _destruct__k2r9zo.component1_7eebsc_k$();
  var isRightToLeft = _destruct__k2r9zo.component2_7eebsb_k$();
  var list = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(4);
  var inductionVariable = 0;
  if (inductionVariable < 4)
    do {
      var index = inductionVariable;
      inductionVariable = inductionVariable + 1 | 0;
      var tmp0_safe_receiver = get_array(props.get_6bo4tg_k$('contentPadding'));
      var tmp1_safe_receiver = get_length(tmp0_safe_receiver == null ? null : getOrNull_1(tmp0_safe_receiver, index));
      var tmp2_elvis_lhs = tmp1_safe_receiver == null ? null : coerceAtLeast_0(tmp1_safe_receiver, 0.0);
      var tmp$ret$4 = tmp2_elvis_lhs == null ? 0.0 : tmp2_elvis_lhs;
      list.add_utx5q5_k$(tmp$ret$4);
    }
     while (inductionVariable < 4);
  var start = list.get_c1px32_k$(0);
  var top = list.get_c1px32_k$(1);
  var end = list.get_c1px32_k$(2);
  var bottom = list.get_c1px32_k$(3);
  var _destruct__k2r9zo_0 = isRightToLeft ? to(end, start) : to(start, end);
  var left = _destruct__k2r9zo_0.component1_7eebsc_k$();
  var right = _destruct__k2r9zo_0.component2_7eebsb_k$();
  var this_0 = listOf_0(['spacing', 'columnSpacing']);
  var destination = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(this_0, 10));
  var _iterator__ex2g4s = this_0.iterator_jk1svi_k$();
  while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
    var item = _iterator__ex2g4s.next_20eer_k$();
    var tmp0_safe_receiver_0 = length_0(props, item);
    var tmp1_elvis_lhs = tmp0_safe_receiver_0 == null ? null : coerceAtLeast_0(tmp0_safe_receiver_0, 0.0);
    var tmp$ret$11 = tmp1_elvis_lhs == null ? 0.0 : tmp1_elvis_lhs;
    destination.add_utx5q5_k$(tmp$ret$11);
  }
  var spacing = destination.get_c1px32_k$(0);
  var gap = destination.get_c1px32_k$(1);
  var columns = get_array(props.get_6bo4tg_k$('columns'));
  var tmp0_safe_receiver_1 = Companion_getInstance_27().of_ml0nxs_k$(props.get_6bo4tg_k$('horizontalAlignment'));
  var tmp1_elvis_lhs_0 = tmp0_safe_receiver_1 == null ? null : tmp0_safe_receiver_1.x_1;
  var across = fromLeft(tmp1_elvis_lhs_0 == null ? 0.0 : tmp1_elvis_lhs_0, isRightToLeft);
  var $this$run = request.canvas_1;
  var _destruct__k2r9zo_1 = to(2 * $this$run.width_1 / $this$run.get_zoom_woywws_k$(), 2 * $this$run.height_1 / $this$run.get_zoom_woywws_k$());
  var widest = _destruct__k2r9zo_1.component1_7eebsc_k$();
  var tallest = _destruct__k2r9zo_1.component2_7eebsb_k$();
  var taken = HashSet.new_kotlin_collections_HashSet_ovxcsm_k$();
  var this_1 = get_indices_0(items);
  var destination_0 = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(this_1, 10));
  var inductionVariable_0 = this_1.first_1;
  var last = this_1.last_1;
  if (inductionVariable_0 <= last)
    do {
      var item_0 = inductionVariable_0;
      inductionVariable_0 = inductionVariable_0 + 1 | 0;
      var index_0 = item_0;
      var tmp0_safe_receiver_2 = node.children_1.get_c1px32_k$(index_0).string_m28nxz_k$('key');
      var tmp;
      if (tmp0_safe_receiver_2 == null) {
        tmp = null;
      } else {
        var accumulator = new Long(-2078137563, -873292572);
        var inductionVariable_1 = 0;
        while (inductionVariable_1 < charSequenceLength(tmp0_safe_receiver_2)) {
          var element = charSequenceGet(tmp0_safe_receiver_2, inductionVariable_1);
          inductionVariable_1 = inductionVariable_1 + 1 | 0;
          var sum = accumulator;
          var tmp$ret$21 = Char__toInt_impl_vasixd(element);
          accumulator = multiply(bitwiseXor(sum, fromInt(tmp$ret$21)), new Long(435, 256));
        }
        tmp = accumulator;
      }
      var tmp1_elvis_lhs_1 = tmp;
      var hash = tmp1_elvis_lhs_1 == null ? fromInt(index_0) : tmp1_elvis_lhs_1;
      var tmp0 = generateSequence(hash, list$lambda);
      var tmp$ret$22;
      $l$block: {
        var _iterator__ex2g4s_0 = tmp0.iterator_jk1svi_k$();
        while (_iterator__ex2g4s_0.hasNext_bitz1p_k$()) {
          var element_0 = _iterator__ex2g4s_0.next_20eer_k$();
          if (taken.add_utx5q5_k$(element_0)) {
            tmp$ret$22 = element_0;
            break $l$block;
          }
        }
        throw NoSuchElementException.new_kotlin_NoSuchElementException_eborbh_k$('Sequence contains no element matching the predicate.');
      }
      var tmp$ret$18 = tmp$ret$22;
      destination_0.add_utx5q5_k$(tmp$ret$18);
    }
     while (!(item_0 === last));
  var ids = destination_0;
  return new View(_this__u8e3s4.budget_1, list$lambda_0(widest, left, right, viewport, top, bottom, columns, gap, items, node, isRightToLeft, across, ids, tallest, spacing, request, props, _this__u8e3s4, inside));
}
function list$lambda(it) {
  return add(it, fromInt(1));
}
function list$lambda$lambda$lambda$lambda$lambda($words, $row, $place) {
  return () => {
    $words.drawIn_w6ctnu_k$($row, $place);
    return Unit_instance;
  };
}
function list$lambda$lambda$lambda$lambda($width, $words) {
  return (row, rowX, rowY) => {
    var place = boxAt(rowX, rowY, $width, 48.0);
    var said = joined(row.heard_yr84c2_k$(list$lambda$lambda$lambda$lambda$lambda($words, row, place)));
    var tmp0_safe_receiver = row.area_hn2p7p_k$(place, Companion_getInstance_29().Rectangle_1, said, Page_instance, emptyList());
    if (tmp0_safe_receiver == null)
      null;
    else {
      row.tap$default_m76c12_k$(tmp0_safe_receiver, 0);
    }
    return Unit_instance;
  };
}
function list$lambda$lambda$lambda($this_list, $inside, $width) {
  return (hidden) => {
    var words = (new TextView($this_list, $this_list.words_1.more_d8r7tv_k$(hidden), $inside.caption_quilar_k$($inside.points_1(12.0), 500, get_paint($inside.get_ink_18j3ib_k$())).copy$default_oc3qjl_k$(VOID, VOID, VOID, VOID, VOID, VOID, VOID, VOID, VOID, VOID, VOID, VOID, VOID, VOID, 12.0))).view_1;
    return new Measured($width, 48.0, VOID, VOID, list$lambda$lambda$lambda$lambda($width, words));
  };
}
function list$lambda$lambda$lambda$lambda_0($rows, $at, $box, $pass, $x, $spacing) {
  return () => {
    var _iterator__ex2g4s = $rows.iterator_jk1svi_k$();
    while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
      var row = _iterator__ex2g4s.next_20eer_k$().component3_7eebsa_k$();
      if ($at._v < $box.bottom_1)
        row.draw_1($pass, $x, $at._v);
      $at._v = $at._v + (row.height_1 + $spacing);
    }
    return Unit_instance;
  };
}
function list$lambda$lambda$lambda_0($pass, $rows, $at, $box, $x, $spacing) {
  return () => {
    $pass.unjudged_xuingy_k$(list$lambda$lambda$lambda$lambda_0($rows, $at, $box, $pass, $x, $spacing));
    return Unit_instance;
  };
}
function list$lambda$lambda($width, $height, $isSqueezed, $top, $rows, $room, $lines, $tallest, $request, $widest, $spacing, $bottom, $props, $all, $this_list, $inside) {
  return (pass, x, y) => {
    var box = boxAt(x, y, $width, $height);
    var tmp;
    if ($isSqueezed) {
      pass.judgeRoom_qpk27s_k$('the list', box);
      tmp = Unit_instance;
    }
    var tmp_0;
    var tmp0_safe_receiver = firstOrNull($rows);
    var tmp1_safe_receiver = tmp0_safe_receiver == null ? null : tmp0_safe_receiver.third_1;
    var tmp2_elvis_lhs = tmp1_safe_receiver == null ? null : tmp1_safe_receiver.height_1;
    if ($top + (tmp2_elvis_lhs == null ? 0.0 : tmp2_elvis_lhs) > $height + 1) {
      var tmp0 = pass.notes_1;
      var element = 'the list shows no whole row';
      tmp0.add_utx5q5_k$(element);
      tmp_0 = Unit_instance;
    }
    var tmp_1;
    if ($room.maxHeight_1 === Infinity) {
      var tmp0_0 = pass.cuts_1;
      var element_0 = new LayoutCut('the list has no limit to its height. Give it weight(1), fillMaxSize() or a height');
      tmp0_0.add_utx5q5_k$(element_0);
      tmp_1 = Unit_instance;
    }
    var tmp_2;
    var tmp0_1 = $lines;
    var tmp$ret$2;
    $l$block_2: {
      var tmp_3;
      if (isInterface(tmp0_1, Collection)) {
        tmp_3 = tmp0_1.isEmpty_y1axqb_k$();
      } else {
        tmp_3 = false;
      }
      if (tmp_3) {
        tmp$ret$2 = false;
        break $l$block_2;
      }
      var _iterator__ex2g4s = tmp0_1.iterator_jk1svi_k$();
      while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
        var element_1 = _iterator__ex2g4s.next_20eer_k$();
        var tmp$ret$4;
        $l$block_1: {
          var tmp_4;
          if (isInterface(element_1, Collection)) {
            tmp_4 = element_1.isEmpty_y1axqb_k$();
          } else {
            tmp_4 = false;
          }
          if (tmp_4) {
            tmp$ret$4 = false;
            break $l$block_1;
          }
          var _iterator__ex2g4s_0 = element_1.iterator_jk1svi_k$();
          while (_iterator__ex2g4s_0.hasNext_bitz1p_k$()) {
            var element_2 = _iterator__ex2g4s_0.next_20eer_k$();
            if (element_2.second_1.part_1.height_1 > $tallest) {
              tmp$ret$4 = true;
              break $l$block_1;
            }
          }
          tmp$ret$4 = false;
        }
        if (tmp$ret$4) {
          tmp$ret$2 = true;
          break $l$block_2;
        }
      }
      tmp$ret$2 = false;
    }
    if (tmp$ret$2) {
      var tmp0_2 = pass.cuts_1;
      var element_3 = new LayoutCut('a row of the list is over twice as high as the widget');
      tmp0_2.add_utx5q5_k$(element_3);
      tmp_2 = Unit_instance;
    }
    var tmp_5;
    if ($request.lists_1.equals(ListStyle_Scrolling_getInstance()) && pass.get_canScroll_8sk3ys_k$() && $width <= $widest) {
      var tmp3_safe_receiver = get_int($props.get_6bo4tg_k$('dropped'));
      var tmp4_elvis_lhs = tmp3_safe_receiver == null ? null : coerceAtLeast(tmp3_safe_receiver, 0);
      var tmp_6 = tmp4_elvis_lhs == null ? 0 : tmp4_elvis_lhs;
      pass.scroll_6snio2_k$(box, $spacing, $top, $bottom, $rows, tmp_6, list$lambda$lambda$lambda($this_list, $inside, $width));
      return Unit_instance;
    }
    var tmp_7;
    if ($request.lists_1.equals(ListStyle_Scrolling_getInstance()) && pass.shows$default_lhrml3_k$(box)) {
      var tmp0_3 = pass.cuts_1;
      var element_4 = new LayoutCut("the list can't scroll. Use one list, whole inside the widget, not in a control, alpha, rotate, scale, blur or an uneven clip, with nothing under or over it");
      tmp0_3.add_utx5q5_k$(element_4);
      tmp_7 = Unit_instance;
    }
    var tmp_8;
    if ($all > $height + 1) {
      var tmp0_4 = pass.notes_1;
      var element_5 = "a list that can't scroll hides rows";
      tmp0_4.add_utx5q5_k$(element_5);
      tmp_8 = Unit_instance;
    }
    var at = {_v: y + $top};
    var tmp_9 = new Rounded(box);
    pass.clipped_ycr04n_k$(tmp_9, list$lambda$lambda$lambda_0(pass, $rows, at, box, x, $spacing));
    return Unit_instance;
  };
}
function list$lambda_0($widest, $left, $right, $viewport, $top, $bottom, $columns, $gap, $items, $node, $isRightToLeft, $across, $ids, $tallest, $spacing, $request, $props, $this_list, $inside) {
  return (room) => {
    var tmp0 = room.maxWidth_1;
    var b = $widest;
    var a = Math.min(tmp0, b) - $left - $right;
    var inner = Math.max(a, 0.0);
    $viewport.width_1 = inner;
    var tmp = $viewport;
    var a_0 = room.maxHeight_1 - $top - $bottom;
    tmp.height_1 = Math.max(a_0, 0.0);
    var tmp0_safe_receiver = $columns;
    var tmp_0;
    switch (get_string(tmp0_safe_receiver == null ? null : firstOrNull(tmp0_safe_receiver))) {
      case null:
        tmp_0 = 1;
        break;
      case 'adaptive':
        var tmp_1 = inner + $gap;
        var tmp2_safe_receiver = $columns;
        var tmp3_elvis_lhs = get_length(tmp2_safe_receiver == null ? null : getOrNull_1(tmp2_safe_receiver, 1));

        var a_1 = (tmp3_elvis_lhs == null ? 0.0 : tmp3_elvis_lhs) + $gap;
        var tmp$ret$3 = Math.max(a_1, 1.0);
        tmp_0 = numberToInt(tmp_1 / tmp$ret$3);
        break;
      default:
        var tmp4_safe_receiver = $columns;
        var tmp5_elvis_lhs = get_int(tmp4_safe_receiver == null ? null : getOrNull_1(tmp4_safe_receiver, 1));
        tmp_0 = tmp5_elvis_lhs == null ? 1 : tmp5_elvis_lhs;
        break;
    }
    var count = coerceIn_0(tmp_0, 1, 24);
    var a_2 = (inner - $gap * (count - 1 | 0)) / count;
    var cell = Math.max(a_2, 0.0);
    var lines = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
    var used = count;
    var index = 0;
    var _iterator__ex2g4s = $items.iterator_jk1svi_k$();
    while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
      var item = _iterator__ex2g4s.next_20eer_k$();
      var _unary__edvuaz = index;
      index = _unary__edvuaz + 1 | 0;
      var index_0 = checkIndexOverflow(_unary__edvuaz);
      var it = $node.children_1.get_c1px32_k$(index_0).props_1.get_6bo4tg_k$('span');
      var tmp_2;
      if (get_string(it) === 'max') {
        tmp_2 = count;
      } else {
        var tmp0_elvis_lhs = get_int(it);
        tmp_2 = tmp0_elvis_lhs == null ? 1 : tmp0_elvis_lhs;
      }
      var tmp$ret$8 = tmp_2;
      var span = coerceIn_0(tmp$ret$8, 1, count);
      if ((used + span | 0) > count) {
        var tmp$ret$10 = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
        lines.add_utx5q5_k$(tmp$ret$10);
        used = 0;
      }
      var width = cell * span + $gap * (span - 1 | 0);
      var part = item.view_1.measure_luen6c_k$(new Constraints($columns == null ? 0.0 : width, width));
      var tmp0_0 = last(lines);
      var it_0 = used * (cell + $gap);
      var tmp$ret$13 = $isRightToLeft ? inner - it_0 - width : it_0;
      var element = to(index_0, new Placed(part, tmp$ret$13, 0.0));
      tmp0_0.add_utx5q5_k$(element);
      used = used + span | 0;
    }
    var tmp_3 = $left + $right;
    var tmp_4;
    if ($columns == null) {
      var tmp$ret$16;
      $l$block: {
        var iterator = lines.iterator_jk1svi_k$();
        if (!iterator.hasNext_bitz1p_k$()) {
          tmp$ret$16 = null;
          break $l$block;
        }
        var maxValue = iterator.next_20eer_k$().get_c1px32_k$(0).second_1.part_1.width_1;
        while (iterator.hasNext_bitz1p_k$()) {
          var v = iterator.next_20eer_k$().get_c1px32_k$(0).second_1.part_1.width_1;
          var a_3 = maxValue;
          maxValue = Math.max(a_3, v);
        }
        tmp$ret$16 = maxValue;
      }
      var tmp6_elvis_lhs = tmp$ret$16;
      tmp_4 = tmp6_elvis_lhs == null ? 0.0 : tmp6_elvis_lhs;
    } else {
      tmp_4 = inner;
    }
    var width_0 = room.width_h0xe6_k$(tmp_3 + tmp_4);
    var destination = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(lines, 10));
    var _iterator__ex2g4s_0 = lines.iterator_jk1svi_k$();
    while (_iterator__ex2g4s_0.hasNext_bitz1p_k$()) {
      var item_0 = _iterator__ex2g4s_0.next_20eer_k$();
      var destination_0 = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(item_0, 10));
      var _iterator__ex2g4s_1 = item_0.iterator_jk1svi_k$();
      while (_iterator__ex2g4s_1.hasNext_bitz1p_k$()) {
        var item_1 = _iterator__ex2g4s_1.next_20eer_k$();
        var cell_0 = item_1.component2_7eebsb_k$();
        var tmp$ret$25 = new Placed(cell_0.part_1, $left + ($columns == null ? (width_0 - $left - $right - cell_0.part_1.width_1) * $across : cell_0.x_1), 0.0);
        destination_0.add_utx5q5_k$(tmp$ret$25);
      }
      var placed = destination_0;
      var tmp_5 = $ids.get_c1px32_k$(item_0.get_c1px32_k$(0).first_1);
      var tmp_6 = item_0.get_size_woubt6_k$();
      var iterator_0 = item_0.iterator_jk1svi_k$();
      if (!iterator_0.hasNext_bitz1p_k$())
        throw NoSuchElementException.new_kotlin_NoSuchElementException_wy3d4q_k$();
      var maxValue_0 = iterator_0.next_20eer_k$().second_1.part_1.height_1;
      while (iterator_0.hasNext_bitz1p_k$()) {
        var v_0 = iterator_0.next_20eer_k$().second_1.part_1.height_1;
        var a_4 = maxValue_0;
        maxValue_0 = Math.max(a_4, v_0);
      }
      var tmp0_1 = maxValue_0;
      var b_0 = $tallest;
      var tmp$ret$30 = Math.min(tmp0_1, b_0);
      var tmp$ret$22 = new Triple(tmp_5, tmp_6, holding(width_0, tmp$ret$30, placed));
      destination.add_utx5q5_k$(tmp$ret$22);
    }
    var rows = destination;
    var tmp_7 = $top + $bottom;
    var destination_1 = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(rows, 10));
    var _iterator__ex2g4s_2 = rows.iterator_jk1svi_k$();
    while (_iterator__ex2g4s_2.hasNext_bitz1p_k$()) {
      var item_2 = _iterator__ex2g4s_2.next_20eer_k$();
      var tmp$ret$33 = item_2.third_1.height_1;
      destination_1.add_utx5q5_k$(tmp$ret$33);
    }
    var tmp_8 = tmp_7 + sum_0(destination_1);
    var a_5 = rows.get_size_woubt6_k$() - 1 | 0;
    var tmp$ret$34 = Math.max(a_5, 0);
    var all = tmp_8 + $spacing * tmp$ret$34;
    var b_1 = $tallest;
    var tmp$ret$35 = Math.min(all, b_1);
    var height = room.height_21djpr_k$(tmp$ret$35);
    var tmp_9 = height + 2;
    var tmp7_safe_receiver = firstOrNull(rows);
    var tmp8_safe_receiver = tmp7_safe_receiver == null ? null : tmp7_safe_receiver.third_1;
    var tmp9_elvis_lhs = tmp8_safe_receiver == null ? null : tmp8_safe_receiver.height_1;
    var a_6 = tmp9_elvis_lhs == null ? 0.0 : tmp9_elvis_lhs;
    var tmp$ret$36 = Math.min(a_6, 48.0);
    var b_2 = $top + tmp$ret$36;
    var isSqueezed = tmp_9 < Math.min(all, b_2);
    var tmp_10 = isSqueezed ? 1 : 0;
    return new Measured(width_0, height, VOID, tmp_10, list$lambda$lambda(width_0, height, isSqueezed, $top, rows, room, lines, $tallest, $request, $widest, $spacing, $bottom, $props, all, $this_list, $inside));
  };
}
function spoken_0(_this__u8e3s4, name, value) {
  return _this__u8e3s4.drawnBy_7j0j77_k$(spoken$lambda(name, value));
}
function progress(_this__u8e3s4, props, inside, label, now) {
  var timer = Companion_instance_32.of_mr65hl_k$(props);
  var tmp;
  if (timer == null) {
    tmp = null;
  } else {
    tmp = toNumber(subtract(coerceIn_1(now, timer.startMillis_1, timer.endMillis_1), timer.startMillis_1)) / toNumber(subtract(timer.endMillis_1, timer.startMillis_1));
  }
  var tmp1_elvis_lhs = tmp;
  var tmp2_elvis_lhs = tmp1_elvis_lhs == null ? get_unitInterval(props.get_wei43m_k$('progress')) : tmp1_elvis_lhs;
  var share = tmp2_elvis_lhs == null ? 0.0 : tmp2_elvis_lhs;
  var tmp_0;
  if (timer == null) {
    tmp_0 = null;
  } else {
    var b = timer.startMillis_1;
    var tmp_1 = compare(now, b) >= 0 ? now : b;
    var tmp0 = new Long(60000, 0);
    var this_0 = subtract(timer.endMillis_1, timer.startMillis_1);
    var b_0 = divide(this_0, fromInt(50));
    var tmp$ret$6 = compare(tmp0, b_0) >= 0 ? tmp0 : b_0;
    var this_1 = coerceAtMost_0(add(tmp_1, tmp$ret$6), timer.endMillis_1);
    var tmp_2;
    if (compare(now, timer.endMillis_1) < 0) {
      tmp_2 = this_1;
    } else {
      tmp_2 = null;
    }
    tmp_0 = tmp_2;
  }
  var staleAt = tmp_0;
  var tmp4_elvis_lhs = inside.paint_c7kytl_k$(props.get_wei43m_k$('color'));
  var tmp_3 = tmp4_elvis_lhs == null ? get_paint(inside.role_wr68n8_k$('primary')) : tmp4_elvis_lhs;
  var tmp5_elvis_lhs = inside.color_98f464_k$(props.get_wei43m_k$('trackColor'));
  var _destruct__k2r9zo = to(tmp_3, tmp5_elvis_lhs == null ? inside.role_wr68n8_k$('secondaryContainer') : tmp5_elvis_lhs);
  var own = _destruct__k2r9zo.component1_7eebsc_k$();
  var track = _destruct__k2r9zo.component2_7eebsb_k$();
  return spoken_0(new View(_this__u8e3s4.budget_1, progress$lambda(staleAt, own, props, inside, share, track)), label, _this__u8e3s4.words_1.percent_l9j23l_k$(share));
}
function dots(_this__u8e3s4, props, inside, label) {
  var tmp = Companion_instance_24;
  var dots = tmp.of_upxmqd_k$(props, Inherited$named$ref(inside));
  var ink = inside.get_ink_18j3ib_k$();
  var wide = dots.columns_1 + (dots.columns_1 - 1 | 0) * dots.gap_1;
  var tall = dots.rows_1 + (dots.rows_1 - 1 | 0) * dots.gap_1;
  var tmp_0;
  if (label == null) {
    tmp_0 = true;
  } else {
    var tmp0 = dots.marks_1;
    var tmp$ret$0;
    $l$block_0: {
      var tmp_1;
      if (isInterface(tmp0, Collection)) {
        tmp_1 = tmp0.isEmpty_y1axqb_k$();
      } else {
        tmp_1 = false;
      }
      if (tmp_1) {
        tmp$ret$0 = true;
        break $l$block_0;
      }
      var _iterator__ex2g4s = tmp0.iterator_jk1svi_k$();
      while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
        var element = _iterator__ex2g4s.next_20eer_k$();
        if (element instanceof Colored) {
          tmp$ret$0 = false;
          break $l$block_0;
        }
      }
      tmp$ret$0 = true;
    }
    tmp_0 = tmp$ret$0;
  }
  var saysCount = tmp_0;
  var tmp_2 = new View(_this__u8e3s4.budget_1, dots$lambda(wide, tall, inside, props, dots, ink));
  var tmp_3;
  if (saysCount) {
    var tmp0_0 = dots.marks_1;
    var destination = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
    var _iterator__ex2g4s_0 = tmp0_0.iterator_jk1svi_k$();
    while (_iterator__ex2g4s_0.hasNext_bitz1p_k$()) {
      var element_0 = _iterator__ex2g4s_0.next_20eer_k$();
      if (!equals(element_0, Blank_instance)) {
        destination.add_utx5q5_k$(element_0);
      }
    }
    tmp_3 = counted(_this__u8e3s4.words_1, destination);
  } else {
    tmp_3 = null;
  }
  return spoken_0(tmp_2, label, tmp_3);
}
function counted(_this__u8e3s4, marks) {
  var destination = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
  var _iterator__ex2g4s = marks.iterator_jk1svi_k$();
  while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
    var element = _iterator__ex2g4s.next_20eer_k$();
    if (!equals(element, Empty_instance)) {
      destination.add_utx5q5_k$(element);
    }
  }
  var first = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
  var second = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
  var _iterator__ex2g4s_0 = destination.iterator_jk1svi_k$();
  while (_iterator__ex2g4s_0.hasNext_bitz1p_k$()) {
    var element_0 = _iterator__ex2g4s_0.next_20eer_k$();
    var tmp;
    if (element_0 instanceof Strength) {
      tmp = element_0.fraction_1 < 1;
    } else {
      tmp = false;
    }
    if (tmp) {
      first.add_utx5q5_k$(element_0);
    } else {
      second.add_utx5q5_k$(element_0);
    }
  }
  var _destruct__k2r9zo = new Pair(first, second);
  var faded = _destruct__k2r9zo.component1_7eebsc_k$();
  var filled = _destruct__k2r9zo.component2_7eebsb_k$();
  var colors = toSet_0(filled).get_size_woubt6_k$();
  var full = colors > 1 ? _this__u8e3s4.dotsInColors_m9h0vb_k$(filled.get_size_woubt6_k$(), marks.get_size_woubt6_k$(), colors) : _this__u8e3s4.dotsFilled_vi0i44_k$(filled.get_size_woubt6_k$(), marks.get_size_woubt6_k$());
  return faded.isEmpty_y1axqb_k$() ? full : full + ', ' + _this__u8e3s4.dotsFaded_yd6ssi_k$(faded.get_size_woubt6_k$(), marks.get_size_woubt6_k$());
}
function spoken$lambda$lambda($pass, $draw) {
  return () => {
    $pass.unjudged_xuingy_k$($draw);
    return Unit_instance;
  };
}
function spoken$lambda($name, $value) {
  return (pass, box, draw) => {
    var tmp = joinToString_0(listOfNotNull([$name, $value]));
    pass.sayInstead_dcdzp_k$(box, tmp, spoken$lambda$lambda(pass, draw));
    return Unit_instance;
  };
}
function progress$ring$arc($box, radius, start, sweep) {
  return new Drawn(listOf(new Arc(get_centerX($box), get_centerY($box), radius, radius, start - 90, sweep)));
}
function progress$ring(_this__u8e3s4, $props, share, track, box, color) {
  var tmp0_elvis_lhs = length_0($props, 'strokeWidth');
  var tmp = tmp0_elvis_lhs == null ? 4.0 : tmp0_elvis_lhs;
  var tmp0 = get_width(box);
  var b = get_height(box);
  var tmp$ret$0 = Math.min(tmp0, b);
  var line = coerceIn(tmp, 0.0, tmp$ret$0 / 2);
  var tmp0_0 = get_width(box);
  var b_0 = get_height(box);
  var radius = (Math.min(tmp0_0, b_0) - line) / 2;
  var tmp_0 = 360 * share;
  var tmp_1 = 4.0 + line;
  var tmp$ret$2 = Math.max(radius, 0.1);
  var _destruct__k2r9zo = to(tmp_0, tmp_1 / tmp$ret$2 * 180 / 3.141592653589793);
  var sweep = _destruct__k2r9zo.component1_7eebsc_k$();
  var gap = _destruct__k2r9zo.component2_7eebsb_k$();
  if (sweep + 2 * Math.min(sweep, gap) < 360) {
    var tmp_2 = sweep + Math.min(sweep, gap);
    var tmp_3 = 360 - sweep;
    var tmp$ret$5 = Math.min(sweep, gap);
    _this__u8e3s4.shape_jf5kho_k$(progress$ring$arc(box, radius, tmp_2, tmp_3 - 2 * tmp$ret$5), track, new Stroke(line, Cap_Round_getInstance()));
  }
  if (sweep > 0) {
    _this__u8e3s4.shape_ruiwh7_k$(progress$ring$arc(box, radius, 0.0, sweep), _this__u8e3s4.fill$default_c2reza_k$(color, box), new Stroke(line, Cap_Round_getInstance()));
  }
}
function progress$bar(_this__u8e3s4, share, track, box, color) {
  var tmp;
  if (share > 0) {
    var tmp0 = get_width(box) * share;
    var tmp0_0 = get_height(box);
    var b = get_width(box);
    var b_0 = Math.min(tmp0_0, b);
    var tmp$ret$1 = Math.max(tmp0, b_0);
    tmp = box.left_1 + tmp$ret$1;
  } else {
    tmp = box.left_1 - 4.0;
  }
  var end = tmp;
  if (end + 4.0 < box.right_1) {
    var tmp_0 = box.copy$default_6ytg3d_k$(end + 4.0);
    var tmp0_1 = get_height(box);
    var b_1 = box.right_1 - end - 4.0;
    var tmp$ret$2 = Math.min(tmp0_1, b_1);
    _this__u8e3s4.shape$default_tljjya_k$(new Rounded(tmp_0, tmp$ret$2 / 2), track);
  }
  if (share > 0) {
    var tmp_1 = box.copy$default_6ytg3d_k$(VOID, VOID, end);
    var tmp0_2 = get_height(box);
    var b_2 = get_width(box);
    var tmp$ret$3 = Math.min(tmp0_2, b_2);
    _this__u8e3s4.shape$default_g5u755_k$(new Rounded(tmp_1, tmp$ret$3 / 2), _this__u8e3s4.fill$default_c2reza_k$(color, box));
  }
  var tmp_2 = box.right_1 - get_height(box) / 2;
  var tmp_3 = get_centerY(box);
  var a = get_height(box);
  var tmp$ret$4 = Math.min(a, 4.0);
  _this__u8e3s4.shape$default_tljjya_k$(new Oval(boxAround(tmp_2, tmp_3, tmp$ret$4 / 2)), last(color.get_colors_c05661_k$()));
}
function progress$lambda$lambda$lambda($pass, $box, $color, $share, $track) {
  return () => {
    progress$bar($pass, $share, $track, $box, $color);
    return Unit_instance;
  };
}
function progress$lambda$lambda($room, $staleAt, $own, $props, $inside, $share, $track) {
  return (pass, x, y) => {
    var box = boxAt(x, y, $room.minWidth_1, $room.minHeight_1);
    var tmp;
    if (pass.shows$default_lhrml3_k$(box)) {
      var tmp0_safe_receiver = $staleAt;
      if (tmp0_safe_receiver == null)
        null;
      else {
        pass.redrawAt_474fje_k$(tmp0_safe_receiver);
      }
      tmp = Unit_instance;
    }
    var color = pass.markPaints_gbzwgu_k$(box)($own);
    var tmp_0;
    if (isOn($props, 'circular')) {
      progress$ring(pass, $props, $share, $track, box, color);
      tmp_0 = Unit_instance;
    } else if ($inside.isRightToLeft_1) {
      var tmp_1 = Companion_instance_18.mirrored_4jhrfe_k$(get_centerX(box));
      pass.transformed_21mzru_k$(tmp_1, progress$lambda$lambda$lambda(pass, box, color, $share, $track));
      tmp_0 = Unit_instance;
    } else {
      progress$bar(pass, $share, $track, box, color);
      tmp_0 = Unit_instance;
    }
    return Unit_instance;
  };
}
function progress$lambda($staleAt, $own, $props, $inside, $share, $track) {
  return (room) => new Measured(room.minWidth_1, room.minHeight_1, VOID, VOID, progress$lambda$lambda(room, $staleAt, $own, $props, $inside, $share, $track));
}
function dots$lambda$lambda$lambda($paints) {
  return (color) => $paints(get_paint(color)).get_colors_c05661_k$().get_c1px32_k$(0);
}
function dots$lambda$lambda($width, $side, $wide, $height, $tall, $inside, $props, $dots, $ink) {
  return (pass, x, y) => {
    var box = boxAt(x + ($width - $side * $wide) / 2, y + ($height - $side * $tall) / 2, $side * $wide, $side * $tall);
    var tmp;
    if ($side <= 0.25) {
      return Unit_instance;
    }
    var paints = pass.markPaints_gbzwgu_k$(box);
    var seen = dots$lambda$lambda$lambda(paints);
    var tmp0_safe_receiver = $inside.color_98f464_k$($props.get_wei43m_k$('color'));
    var tmp_0;
    if (tmp0_safe_receiver == null) {
      tmp_0 = null;
    } else {
      tmp_0 = seen(tmp0_safe_receiver);
    }
    var tmp1_elvis_lhs = tmp_0;
    var tone = tmp1_elvis_lhs == null ? pass.legible_vv76dq_k$($inside.role_wr68n8_k$('primary'), box) : tmp1_elvis_lhs;
    var index = 0;
    var _iterator__ex2g4s = $dots.marks_1.iterator_jk1svi_k$();
    while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
      var item = _iterator__ex2g4s.next_20eer_k$();
      var _unary__edvuaz = index;
      index = _unary__edvuaz + 1 | 0;
      var tmp0 = checkIndexOverflow(_unary__edvuaz);
      $l$block: {
        var _destruct__k2r9zo = $dots.fillsColumns_1 ? to(tmp0 / $dots.rows_1 | 0, tmp0 % $dots.rows_1 | 0) : to(tmp0 % $dots.columns_1 | 0, tmp0 / $dots.columns_1 | 0);
        var column = _destruct__k2r9zo.component1_7eebsc_k$();
        var row = _destruct__k2r9zo.component2_7eebsb_k$();
        var place = boxAt(box.left_1 + column * $side * (1 + $dots.gap_1), box.top_1 + row * $side * (1 + $dots.gap_1), $side, $side);
        var tmp_1;
        if (equals(item, Blank_instance)) {
          break $l$block;
        } else {
          if (equals(item, Empty_instance)) {
            var tmp1_elvis_lhs_0 = $dots.empty_1;
            tmp_1 = tmp1_elvis_lhs_0 == null ? $ink.faded_i2m1pa_k$(0.12) : tmp1_elvis_lhs_0;
          } else {
            if (item instanceof Strength) {
              tmp_1 = tone.faded_i2m1pa_k$(0.25 + 0.75 * item.fraction_1);
            } else {
              if (item instanceof Colored) {
                tmp_1 = seen(item.color_1);
              } else {
                noWhenBranchMatchedException();
              }
            }
          }
        }
        var color = tmp_1;
        pass.shape$default_tljjya_k$(new Rounded(place, $side * $dots.corner_1), color);
        var b = $side * 0.12;
        var line = Math.max(1.0, b);
        if (tmp0 === $dots.today_1 && $side > line * 2) {
          var tmp_2 = grown(place, -line / 2);
          var b_0 = $side * $dots.corner_1 - line / 2;
          var tmp$ret$6 = Math.max(0.0, b_0);
          pass.shape_jf5kho_k$(new Rounded(tmp_2, tmp$ret$6), $ink, new Stroke(line));
        }
      }
    }
    return Unit_instance;
  };
}
function dots$lambda($wide, $tall, $inside, $props, $dots, $ink) {
  return (room) => {
    var tmp0 = room.maxWidth_1 / $wide;
    var b = room.maxHeight_1 / $tall;
    var it = Math.min(tmp0, b);
    var side = isFinite(it) ? it : 10.0;
    var _destruct__k2r9zo = to(room.width_h0xe6_k$(side * $wide), room.height_21djpr_k$(side * $tall));
    var width = _destruct__k2r9zo.component1_7eebsc_k$();
    var height = _destruct__k2r9zo.component2_7eebsb_k$();
    return new Measured(width, height, VOID, VOID, dots$lambda$lambda(width, side, $wide, height, $tall, $inside, $props, $dots, $ink));
  };
}
function takesAnyHeight(node) {
  var tmp;
  var tmp_0;
  if (setOf_0(['Chart', 'Dots', 'Image']).contains_aljjnj_k$(node.type_1)) {
    tmp_0 = true;
  } else {
    var tmp0 = node.get_steps_iyq03i_k$();
    var tmp$ret$0;
    $l$block_0: {
      var tmp_1;
      if (isInterface(tmp0, Collection)) {
        tmp_1 = tmp0.isEmpty_y1axqb_k$();
      } else {
        tmp_1 = false;
      }
      if (tmp_1) {
        tmp$ret$0 = false;
        break $l$block_0;
      }
      var _iterator__ex2g4s = tmp0.iterator_jk1svi_k$();
      while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
        var element = _iterator__ex2g4s.next_20eer_k$();
        if (get_name(element) === 'aspectRatio') {
          tmp$ret$0 = true;
          break $l$block_0;
        }
      }
      tmp$ret$0 = false;
    }
    tmp_0 = tmp$ret$0;
  }
  if (tmp_0) {
    var tmp0_0 = node.get_steps_iyq03i_k$();
    var tmp$ret$2;
    $l$block_2: {
      var tmp_2;
      if (isInterface(tmp0_0, Collection)) {
        tmp_2 = tmp0_0.isEmpty_y1axqb_k$();
      } else {
        tmp_2 = false;
      }
      if (tmp_2) {
        tmp$ret$2 = true;
        break $l$block_2;
      }
      var _iterator__ex2g4s_0 = tmp0_0.iterator_jk1svi_k$();
      while (_iterator__ex2g4s_0.hasNext_bitz1p_k$()) {
        var element_0 = _iterator__ex2g4s_0.next_20eer_k$();
        if (get_name(element_0) === 'size') {
          tmp$ret$2 = false;
          break $l$block_2;
        }
      }
      tmp$ret$2 = true;
    }
    tmp = tmp$ret$2;
  } else {
    tmp = false;
  }
  return tmp;
}
function get_name(_this__u8e3s4) {
  return get_string(firstOrNull(_this__u8e3s4));
}
function get_label(_this__u8e3s4) {
  var tmp0 = _this__u8e3s4.get_steps_iyq03i_k$();
  var tmp$ret$0;
  $l$block: {
    var _iterator__ex2g4s = tmp0.iterator_jk1svi_k$();
    while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
      var element = _iterator__ex2g4s.next_20eer_k$();
      if (get_name(element) === 'semantics') {
        tmp$ret$0 = element;
        break $l$block;
      }
    }
    tmp$ret$0 = null;
  }
  var tmp0_safe_receiver = tmp$ret$0;
  var tmp1_safe_receiver = get_string(tmp0_safe_receiver == null ? null : getOrNull_1(tmp0_safe_receiver, 1));
  var tmp;
  if (tmp1_safe_receiver == null) {
    tmp = null;
  } else {
    var tmp_0;
    if (!isBlank(tmp1_safe_receiver)) {
      tmp_0 = tmp1_safe_receiver;
    } else {
      tmp_0 = null;
    }
    tmp = tmp_0;
  }
  var tmp2_safe_receiver = tmp;
  return tmp2_safe_receiver == null ? null : bounded(tmp2_safe_receiver);
}
function targetOf($this, node) {
  var control = node.get_control_h02tf8_k$();
  var tmp;
  if (control == null) {
    tmp = null;
  } else {
    if (control instanceof Link_0) {
      var tmp0_safe_receiver = control.url_1;
      var tmp_0;
      if (tmp0_safe_receiver == null) {
        tmp_0 = null;
      } else {
        tmp_0 = new Link(tmp0_safe_receiver);
      }
      tmp = tmp_0;
    } else {
      if (control instanceof Act_0) {
        var tmp1_safe_receiver = control.action_1;
        var tmp_1;
        if (tmp1_safe_receiver == null) {
          tmp_1 = null;
        } else {
          tmp_1 = new Act(new Run(new Action(tmp1_safe_receiver, control.args_1)), $this.request_1.slowActions_1.contains_aljjnj_k$(tmp1_safe_receiver));
        }
        tmp = tmp_1;
      } else {
        noWhenBranchMatchedException();
      }
    }
  }
  var tmp2_safe_receiver = tmp;
  var tmp_2;
  if (tmp2_safe_receiver == null) {
    tmp_2 = null;
  } else {
    var tmp_3;
    var tmp0_safe_receiver_0 = node.get_clickable_nz74qv_k$();
    if (get_bool(tmp0_safe_receiver_0 == null ? null : tmp0_safe_receiver_0.get_6bo4tg_k$('enabled')) === false) {
      tmp_3 = Unavailable_instance;
    } else {
      tmp_3 = tmp2_safe_receiver;
    }
    tmp_2 = tmp_3;
  }
  return tmp_2;
}
function named_0($this, label, heard, wordsOf) {
  var first = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
  var second = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
  var _iterator__ex2g4s = heard.iterator_jk1svi_k$();
  while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
    var element = _iterator__ex2g4s.next_20eer_k$();
    if (element.isText_1) {
      first.add_utx5q5_k$(element);
    } else {
      second.add_utx5q5_k$(element);
    }
  }
  var _destruct__k2r9zo = new Pair(first, second);
  var texts = _destruct__k2r9zo.component1_7eebsc_k$();
  var labels = _destruct__k2r9zo.component2_7eebsb_k$();
  var tmp = listOfNotNull_0(label);
  var destination = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(texts, 10));
  var _iterator__ex2g4s_0 = texts.iterator_jk1svi_k$();
  while (_iterator__ex2g4s_0.hasNext_bitz1p_k$()) {
    var item = _iterator__ex2g4s_0.next_20eer_k$();
    destination.add_utx5q5_k$(wordsOf(item));
  }
  var destination_0 = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
  var _iterator__ex2g4s_1 = destination.iterator_jk1svi_k$();
  while (_iterator__ex2g4s_1.hasNext_bitz1p_k$()) {
    var element_0 = _iterator__ex2g4s_1.next_20eer_k$();
    if (!(!(label == null) && contains_2(named$spaced(label), named$spaced(element_0), true))) {
      destination_0.add_utx5q5_k$(element_0);
    }
  }
  var name = plus_0(tmp, destination_0);
  var destination_1 = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(labels, 10));
  var _iterator__ex2g4s_2 = labels.iterator_jk1svi_k$();
  while (_iterator__ex2g4s_2.hasNext_bitz1p_k$()) {
    var item_0 = _iterator__ex2g4s_2.next_20eer_k$();
    var tmp$ret$9 = item_0.words_1;
    destination_1.add_utx5q5_k$(tmp$ret$9);
  }
  var tmp0 = distinct(destination_1);
  var destination_2 = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
  var _iterator__ex2g4s_3 = tmp0.iterator_jk1svi_k$();
  while (_iterator__ex2g4s_3.hasNext_bitz1p_k$()) {
    var element_1 = _iterator__ex2g4s_3.next_20eer_k$();
    var tmp$ret$13;
    $l$block_0: {
      var tmp_0;
      if (isInterface(name, Collection)) {
        tmp_0 = name.isEmpty_y1axqb_k$();
      } else {
        tmp_0 = false;
      }
      if (tmp_0) {
        tmp$ret$13 = true;
        break $l$block_0;
      }
      var _iterator__ex2g4s_4 = name.iterator_jk1svi_k$();
      while (_iterator__ex2g4s_4.hasNext_bitz1p_k$()) {
        var element_2 = _iterator__ex2g4s_4.next_20eer_k$();
        if (equals_0(element_2, element_1, true)) {
          tmp$ret$13 = false;
          break $l$block_0;
        }
      }
      tmp$ret$13 = true;
    }
    if (tmp$ret$13) {
      destination_2.add_utx5q5_k$(element_1);
    }
  }
  var more = destination_2;
  return joinToString_0(plus_0(name, more));
}
function wrapped($this, inner, step, node, inside) {
  var isRightToLeft = inside.isRightToLeft_1;
  var tmp;
  switch (get_name(step)) {
    case 'size':
      var tmp_0 = wrapped$side(step, 1);
      var tmp_1 = wrapped$side(step, 2);
      var tmp_2 = wrapped$side(step, 3);
      var tmp_3 = wrapped$side(step, 4);
      var tmp_4 = !(get_bool(getOrNull_1(step, 5)) === false);
      var tmp_5;
      var tmp_6;
      if (!(node.type_1 === 'Box')) {
        tmp_6 = true;
      } else {
        tmp_6 = !node.children_1.isEmpty_y1axqb_k$();
      }

      if (tmp_6) {
        tmp_5 = true;
      } else {
        var tmp0 = node.get_steps_iyq03i_k$();
        var tmp$ret$1;
        $l$block_0: {
          var tmp_7;
          if (isInterface(tmp0, Collection)) {
            tmp_7 = tmp0.isEmpty_y1axqb_k$();
          } else {
            tmp_7 = false;
          }
          if (tmp_7) {
            tmp$ret$1 = false;
            break $l$block_0;
          }
          var _iterator__ex2g4s = tmp0.iterator_jk1svi_k$();
          while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
            var element = _iterator__ex2g4s.next_20eer_k$();
            if (get_name(element) === 'background') {
              tmp$ret$1 = true;
              break $l$block_0;
            }
          }
          tmp$ret$1 = false;
        }
        tmp_5 = tmp$ret$1;
      }

      tmp = sized($this, inner, tmp_0, tmp_1, tmp_2, tmp_3, tmp_4, tmp_5);
      break;
    case 'defaultMinSize':
      tmp = wrapped$constrained(inner, Modifiers$wrapped$lambda(step));
      break;
    case 'minTouch':
      tmp = inner.wrapped_5ifyjw_k$(Modifiers$wrapped$lambda_0);
      break;
    case 'fill':
      tmp = wrapped$constrained(inner, Modifiers$wrapped$lambda_1(step));
      break;
    case 'fillParent':
      var tmp1_safe_receiver = inside.viewport_1;
      var tmp_8;
      if (tmp1_safe_receiver == null) {
        tmp_8 = null;
      } else {
        var tmp_9;
        var tmp_10;
        if (tmp1_safe_receiver.rowsGrow_1) {
          tmp_10 = !node.contains_dwqvbo_k$(takesAnyHeight$ref());
        } else {
          tmp_10 = false;
        }
        if (tmp_10) {
          tmp_9 = tmp1_safe_receiver;
        } else {
          tmp_9 = null;
        }
        tmp_8 = tmp_9;
      }

      var list = tmp_8;
      tmp = wrapped$constrained(inner, Modifiers$wrapped$lambda_2(inside, list, inner, step));
      break;
    case 'wrap':
      tmp = inner.wrapped_5ifyjw_k$(Modifiers$wrapped$lambda_3(step, isRightToLeft));
      break;
    case 'aspectRatio':
      tmp = inner.wrapped_5ifyjw_k$(Modifiers$wrapped$lambda_4(step));
      break;
    case 'intrinsic':
      tmp = wrapped$constrained(inner, Modifiers$wrapped$lambda_5(step, inner));
      break;
    case 'padding':
      var tmp2_elvis_lhs = wrapped$side(step, 1);
      var tmp_11 = tmp2_elvis_lhs == null ? 0.0 : tmp2_elvis_lhs;
      var tmp3_elvis_lhs = wrapped$side(step, 2);
      var tmp_12 = tmp3_elvis_lhs == null ? 0.0 : tmp3_elvis_lhs;
      var tmp4_elvis_lhs = wrapped$side(step, 3);
      var tmp_13 = tmp4_elvis_lhs == null ? 0.0 : tmp4_elvis_lhs;
      var tmp5_elvis_lhs = wrapped$side(step, 4);
      tmp = inner.padded_qxywwl_k$(tmp_11, tmp_12, tmp_13, tmp5_elvis_lhs == null ? 0.0 : tmp5_elvis_lhs, isRightToLeft);
      break;
    case 'offset':
      tmp = inner.wrapped_5ifyjw_k$(Modifiers$wrapped$lambda_6(isRightToLeft, step));
      break;
    case 'background':
      var tmp6_safe_receiver = inside.paint_c7kytl_k$(getOrNull_1(step, 1));
      var tmp_14;
      if (tmp6_safe_receiver == null) {
        tmp_14 = null;
      } else {
        tmp_14 = inner.drawnBy_7j0j77_k$(Modifiers$wrapped$lambda_7(tmp6_safe_receiver, step, isRightToLeft));
      }

      tmp = tmp_14;
      break;
    case 'border':
      var tmp7_safe_receiver = inside.paint_c7kytl_k$(getOrNull_1(step, 2));
      var tmp_15;
      if (tmp7_safe_receiver == null) {
        tmp_15 = null;
      } else {
        tmp_15 = inner.drawnBy_7j0j77_k$(Modifiers$wrapped$lambda_8(tmp7_safe_receiver, step, isRightToLeft));
      }

      tmp = tmp_15;
      break;
    case 'clip':
      tmp = wrapped$layer(inner, Modifiers$wrapped$lambda_9(step, isRightToLeft));
      break;
    case 'dropShadow':
      tmp = inner.drawnBy_7j0j77_k$(Modifiers$wrapped$lambda_10(inside, step, isRightToLeft));
      break;
    case 'alpha':
      var tmp8_safe_receiver = get_unitInterval(getOrNull_1(step, 1));
      var tmp_16;
      if (tmp8_safe_receiver == null) {
        tmp_16 = null;
      } else {
        var tmp_17;
        if (tmp8_safe_receiver < 1) {
          tmp_17 = tmp8_safe_receiver;
        } else {
          tmp_17 = null;
        }
        tmp_16 = tmp_17;
      }

      var tmp9_safe_receiver = tmp_16;
      var tmp_18;
      if (tmp9_safe_receiver == null) {
        tmp_18 = null;
      } else {
        tmp_18 = wrapped$layer(inner, Modifiers$wrapped$lambda_11(tmp9_safe_receiver));
      }

      tmp = tmp_18;
      break;
    case 'rotate':
      var tmp10_safe_receiver = get_finite(getOrNull_1(step, 1));
      var tmp_19;
      if (tmp10_safe_receiver == null) {
        tmp_19 = null;
      } else {
        tmp_19 = wrapped$layer(inner, Modifiers$wrapped$lambda_12(tmp10_safe_receiver));
      }

      tmp = tmp_19;
      break;
    case 'scale':
      tmp = wrapped$layer(inner, Modifiers$wrapped$lambda_13(step));
      break;
    case 'blur':
      var tmp11_safe_receiver = wrapped$side(step, 1);
      var tmp_20;
      if (tmp11_safe_receiver == null) {
        tmp_20 = null;
      } else {
        var tmp_21;
        if (tmp11_safe_receiver > 0) {
          tmp_21 = tmp11_safe_receiver;
        } else {
          tmp_21 = null;
        }
        tmp_20 = tmp_21;
      }

      var tmp12_safe_receiver = tmp_20;
      var tmp_22;
      if (tmp12_safe_receiver == null) {
        tmp_22 = null;
      } else {
        tmp_22 = wrapped$layer(inner, Modifiers$wrapped$lambda_14(tmp12_safe_receiver));
      }

      tmp = tmp_22;
      break;
    default:
      tmp = null;
      break;
  }
  var tmp13_elvis_lhs = tmp;
  return tmp13_elvis_lhs == null ? inner : tmp13_elvis_lhs;
}
function sized($this, inner, minWidth, maxWidth, minHeight, maxHeight, isHeld, shows) {
  return inner.wrapped_5ifyjw_k$(Modifiers$sized$lambda(minWidth, maxWidth, minHeight, maxHeight, isHeld, shows));
}
function Modifiers$around$lambda($area, $edge, $target, $path, this$0, $marks, $inside, $node) {
  return (pass, box, draw) => {
    $area._v = pass.area_hn2p7p_k$(box, $edge, '', $target, $path);
    draw();
    var tmp;
    var tmp_0;
    var tmp_1;
    var tmp0 = this$0.request_1.tapped_1;
    var key = $path;
    if ((isInterface(tmp0, KtMap) ? tmp0 : THROW_CCE()).containsKey_aw81wo_k$(key)) {
      tmp_1 = pass.get_marks_iv3db1_k$() === $marks._v;
    } else {
      tmp_1 = false;
    }
    if (tmp_1) {
      var tmp0_safe_receiver = $area._v;
      var tmp_2;
      if (tmp0_safe_receiver == null) {
        tmp_2 = null;
      } else {
        tmp_2 = pass.liesOnPainting_oojd8p_k$(tmp0_safe_receiver);
      }
      tmp_0 = tmp_2 === true;
    } else {
      tmp_0 = false;
    }
    if (tmp_0) {
      var tmp0_0 = get_width(box);
      var b = get_height(box);
      var tmp$ret$4 = Math.min(tmp0_0, b);
      pass.shape$default_tljjya_k$(new Rounded(box, tmp$ret$4 / 4), $inside.role_wr68n8_k$('outline'));
      tmp = Unit_instance;
    }
    var tmp_3;
    if (!($area._v == null)) {
      pass.judgeEdge_uwx8x6_k$('a control', box);
      tmp_3 = Unit_instance;
    }
    var tmp_4;
    if (!($node.type_1 === 'Text')) {
      pass.showsSide_fa053j_k$($path, box);
      tmp_4 = Unit_instance;
    }
    return Unit_instance;
  };
}
function Modifiers$around$lambda$lambda(this$0, $path, $pass, $draw) {
  return () => {
    var tmp;
    var tmp0 = this$0.request_1.tapped_1;
    var key = $path;
    if ((isInterface(tmp0, KtMap) ? tmp0 : THROW_CCE()).containsKey_aw81wo_k$(key)) {
      $pass.paled_jkolt2_k$(0.4, $draw);
      tmp = Unit_instance;
    } else {
      tmp = $draw();
    }
    return Unit_instance;
  };
}
function Modifiers$around$lambda$lambda_0(it) {
  return it.words_1;
}
function Modifiers$around$lambda$lambda_1(it) {
  return it.uncut_1;
}
function Modifiers$around$lambda_0($marks, $area, $group, $target, $label, $saysLabel, this$0, $isChecked, $role, $path) {
  return (pass, _unused_var__etf5q3, draw) => {
    var index = pass.taps_1.get_size_woubt6_k$();
    $marks._v = pass.get_marks_iv3db1_k$();
    $area._v = null;
    var tmp = equals($target, Unavailable_instance);
    var heard = pass.inControl_sr6fvp_k$($group, tmp, Modifiers$around$lambda$lambda(this$0, $path, pass, draw));
    var tmp_0;
    if (equals($target, Unavailable_instance)) {
      pass.taps_1.subList_xle3r2_k$(index, pass.taps_1.get_size_woubt6_k$()).clear_j9egeb_k$();
      tmp_0 = Unit_instance;
    }
    var tmp0_safe_receiver = $label;
    var this_0 = tmp0_safe_receiver == null ? null : bounded(tmp0_safe_receiver, 120);
    var tmp_1;
    if (!$saysLabel) {
      tmp_1 = this_0;
    } else {
      tmp_1 = null;
    }
    var own = tmp_1;
    var this_1 = bounded(named_0(this$0, own, heard, Modifiers$around$lambda$lambda_0), 500);
    var tmp_2;
    if (isBlank(this_1)) {
      tmp_2 = this$0.services_1.words_1.get_unnamedControl_sacovu_k$();
    } else {
      tmp_2 = this_1;
    }
    var name = tmp_2;
    var this_2 = named_0(this$0, own, heard, Modifiers$around$lambda$lambda_1);
    var tmp_3;
    var tmp_4;
    if (!isBlank(this_2)) {
      tmp_4 = this_2.length <= 200;
    } else {
      tmp_4 = false;
    }
    if (tmp_4) {
      tmp_3 = this_2;
    } else {
      tmp_3 = null;
    }
    var uncut = tmp_3;
    var state = equals($target, Unavailable_instance) ? ', ' + this$0.services_1.words_1.get_unavailable_2w02jr_k$() : '';
    var tmp1_safe_receiver = $area._v;
    if (tmp1_safe_receiver == null)
      null;
    else {
      var tmp_5 = name + state;
      pass.tap_wlzl6m_k$(tmp1_safe_receiver.copy$default_3jvov5_k$(VOID, VOID, tmp_5, VOID, VOID, $isChecked, $role, uncut == null ? null : uncut + state), $marks._v, index, heard, !($label == null));
    }
    return Unit_instance;
  };
}
function Modifiers$around$lambda_1(it) {
  return !(it.get_clickable_nz74qv_k$() == null) || it.get_isList_ew1iwh_k$();
}
function Modifiers$around$lambda_2($holdsControls, $label) {
  return (pass, box, draw) => {
    var tmp;
    if ($holdsControls) {
      pass.say$default_spnk3r_k$(box, $label, false);
      draw();
      tmp = Unit_instance;
    } else {
      pass.sayInstead_dcdzp_k$(box, $label, draw);
      tmp = Unit_instance;
    }
    return Unit_instance;
  };
}
function around$first($steps, names) {
  var tmp$ret$0;
  $l$block: {
    var _iterator__ex2g4s = $steps.iterator_jk1svi_k$();
    while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
      var element = _iterator__ex2g4s.next_20eer_k$();
      if (contains_0(names, get_name(element))) {
        tmp$ret$0 = element;
        break $l$block;
      }
    }
    tmp$ret$0 = null;
  }
  return tmp$ret$0;
}
function named$spaced(text) {
  return ' ' + replace(text, ', ', ' ') + ' ';
}
function Modifiers$wrapped$constrained$lambda($change) {
  return ($this$wrapped, it) => $this$wrapped.measure_luen6c_k$($change(it));
}
function Modifiers$wrapped$layer$lambda(it) {
  return it;
}
function wrapped$number($step, at) {
  return get_length(getOrNull_1($step, at));
}
function wrapped$side($step, at) {
  var tmp0_safe_receiver = wrapped$number($step, at);
  return tmp0_safe_receiver == null ? null : coerceAtLeast_0(tmp0_safe_receiver, 0.0);
}
function wrapped$isOn($step, at) {
  return get_bool(getOrNull_1($step, at)) === true;
}
function wrapped$shape($step, isRightToLeft, at) {
  return Companion_getInstance_29().of_r5qjd7_k$(getOrNull_1($step, at), isRightToLeft);
}
function wrapped$constrained($inner, change) {
  return $inner.wrapped_5ifyjw_k$(Modifiers$wrapped$constrained$lambda(change));
}
function wrapped$layer($inner, effect) {
  return wrapped$constrained($inner, Modifiers$wrapped$layer$lambda).drawnBy_7j0j77_k$(effect);
}
function wrapped$share($step, at, of) {
  var tmp0_safe_receiver = wrapped$number($step, at);
  var tmp;
  if (tmp0_safe_receiver == null) {
    tmp = null;
  } else {
    var tmp_0;
    if ((of == null ? null : isFinite(of)) === true) {
      tmp_0 = tmp0_safe_receiver;
    } else {
      tmp_0 = null;
    }
    tmp = tmp_0;
  }
  var tmp1_safe_receiver = tmp;
  var tmp_1;
  if (tmp1_safe_receiver == null) {
    tmp_1 = null;
  } else {
    var a = tmp1_safe_receiver * (of == null ? 0.0 : of);
    tmp_1 = Math.max(a, 0.0);
  }
  return tmp_1;
}
function Modifiers$wrapped$lambda($step) {
  return (it) => {
    var tmp;
    if (it.minWidth_1 === 0.0) {
      var tmp0_elvis_lhs = wrapped$side($step, 1);
      tmp = it.width_h0xe6_k$(tmp0_elvis_lhs == null ? 0.0 : tmp0_elvis_lhs);
    } else {
      tmp = it.minWidth_1;
    }
    var tmp_0 = tmp;
    var tmp_1;
    if (it.minHeight_1 === 0.0) {
      var tmp1_elvis_lhs = wrapped$side($step, 2);
      tmp_1 = it.height_21djpr_k$(tmp1_elvis_lhs == null ? 0.0 : tmp1_elvis_lhs);
    } else {
      tmp_1 = it.minHeight_1;
    }
    return it.copy$default_6v5nxh_k$(tmp_0, VOID, tmp_1);
  };
}
function Modifiers$wrapped$lambda_0($this$wrapped, room) {
  var own = $this$wrapped.measure_luen6c_k$(room);
  var a = own.width_1;
  var tmp = Math.max(a, 48.0);
  var a_0 = own.height_1;
  var tmp$ret$1 = Math.max(a_0, 48.0);
  var _destruct__k2r9zo = to(tmp, tmp$ret$1);
  var width = _destruct__k2r9zo.component1_7eebsc_k$();
  var height = _destruct__k2r9zo.component2_7eebsb_k$();
  return holding(width, height, listOf(new Placed(own, (width - own.width_1) / 2, (height - own.height_1) / 2)));
}
function Modifiers$wrapped$lambda_1($step) {
  return (it) => {
    var tmp0_safe_receiver = wrapped$share($step, 1, it.maxWidth_1);
    var tmp;
    if (tmp0_safe_receiver == null) {
      tmp = null;
    } else {
      tmp = it.width_h0xe6_k$(tmp0_safe_receiver);
    }
    var tmp_0 = tmp;
    var tmp1_safe_receiver = wrapped$share($step, 2, it.maxHeight_1);
    var tmp_1;
    if (tmp1_safe_receiver == null) {
      tmp_1 = null;
    } else {
      tmp_1 = it.height_21djpr_k$(tmp1_safe_receiver);
    }
    return it.fixed_vby2xi_k$(tmp_0, tmp_1);
  };
}
function takesAnyHeight$ref() {
  return constructCallableReference((p0) => takesAnyHeight(p0), 1, 0, 5, 'takesAnyHeight');
}
function Modifiers$wrapped$lambda_2($inside, $list, $inner, $step) {
  return (room) => {
    var tmp0_safe_receiver = $inside.viewport_1;
    var tmp = wrapped$share($step, 1, tmp0_safe_receiver == null ? null : tmp0_safe_receiver.width_1);
    var tmp1_safe_receiver = $inside.viewport_1;
    var asked = room.fixed_vby2xi_k$(tmp, wrapped$share($step, 2, tmp1_safe_receiver == null ? null : tmp1_safe_receiver.height_1));
    var tmp_0;
    if ($list == null || !(room.maxHeight_1 === Infinity) || asked.maxHeight_1 === Infinity) {
      return asked;
    }
    var needed = $inner.measure_luen6c_k$(asked.copy$default_6v5nxh_k$(VOID, VOID, 0.0, Infinity, true)).height_1;
    var tmp0 = asked.maxHeight_1 * $inside.textGrowth_1 * $inside.textGrowth_1;
    var b = $list.height_1;
    var most = Math.min(tmp0, b);
    var tmp_1;
    if (needed > asked.maxHeight_1 + 0.5) {
      var a = needed + 10.0;
      var tmp0_0 = Math.min(a, most);
      var b_0 = asked.maxHeight_1;
      var tmp$ret$2 = Math.max(tmp0_0, b_0);
      tmp_1 = asked.fixed$default_50vks2_k$(VOID, tmp$ret$2);
    } else {
      tmp_1 = asked;
    }
    return tmp_1;
  };
}
function Modifiers$wrapped$lambda_3($step, $isRightToLeft) {
  return ($this$wrapped, room) => {
    var tmp0_elvis_lhs = Companion_getInstance_27().of_ml0nxs_k$(getOrNull_1($step, 1));
    var _destruct__k2r9zo = tmp0_elvis_lhs == null ? Companion_getInstance_27().Center_1 : tmp0_elvis_lhs;
    var x = _destruct__k2r9zo.component1_7eebsc_k$();
    var y = _destruct__k2r9zo.component2_7eebsb_k$();
    var free = wrapped$isOn($step, 2) ? new Constraints(VOID, VOID, VOID, VOID, room.isIntrinsic_1) : room.get_loose_iusghh_k$();
    var _destruct__k2r9zo_0 = to(x == null ? room : free, y == null ? room : free);
    var across = _destruct__k2r9zo_0.component1_7eebsc_k$();
    var down = _destruct__k2r9zo_0.component2_7eebsb_k$();
    var own = $this$wrapped.measure_luen6c_k$(across.copy$default_6v5nxh_k$(VOID, VOID, down.minHeight_1, down.maxHeight_1));
    var _destruct__k2r9zo_1 = to(room.width_h0xe6_k$(own.width_1), room.height_21djpr_k$(own.height_1));
    var width = _destruct__k2r9zo_1.component1_7eebsc_k$();
    var height = _destruct__k2r9zo_1.component2_7eebsb_k$();
    var tmp = width - own.width_1;
    var tmp_0 = tmp * fromLeft(x == null ? 0.0 : x, $isRightToLeft);
    var tmp_1 = height - own.height_1;
    return holding(width, height, listOf(new Placed(own, tmp_0, tmp_1 * (y == null ? 0.0 : y))));
  };
}
function Modifiers$wrapped$lambda$lambda(pass, _unused_var__etf5q3, draw) {
  draw();
  var tmp0 = pass.notes_1;
  var element = 'a part with a set ratio is larger than its room';
  tmp0.add_utx5q5_k$(element);
  return Unit_instance;
}
function Modifiers$wrapped$lambda_4($step) {
  return ($this$wrapped, room) => {
    var tmp0_elvis_lhs = wrapped$number($step, 1);
    var ratio = coerceIn(tmp0_elvis_lhs == null ? 1.0 : tmp0_elvis_lhs, 0.001, 1000.0);
    var this_0 = listOf_0([room.maxWidth_1, room.minWidth_1]);
    var destination = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(this_0, 10));
    var _iterator__ex2g4s = this_0.iterator_jk1svi_k$();
    while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
      var item = _iterator__ex2g4s.next_20eer_k$();
      var tmp$ret$2 = to(item, item / ratio);
      destination.add_utx5q5_k$(tmp$ret$2);
    }
    var tmp = destination;
    var this_1 = listOf_0([room.maxHeight_1, room.minHeight_1]);
    var destination_0 = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(this_1, 10));
    var _iterator__ex2g4s_0 = this_1.iterator_jk1svi_k$();
    while (_iterator__ex2g4s_0.hasNext_bitz1p_k$()) {
      var item_0 = _iterator__ex2g4s_0.next_20eer_k$();
      var tmp$ret$5 = to(item_0 * ratio, item_0);
      destination_0.add_utx5q5_k$(tmp$ret$5);
    }
    var _destruct__k2r9zo = to(tmp, destination_0);
    var byWidth = _destruct__k2r9zo.component1_7eebsc_k$();
    var byHeight = _destruct__k2r9zo.component2_7eebsb_k$();
    var tmp0 = wrapped$isOn($step, 2) ? zip(byHeight, byWidth) : zip(byWidth, byHeight);
    var destination_1 = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
    var _iterator__ex2g4s_1 = tmp0.iterator_jk1svi_k$();
    while (_iterator__ex2g4s_1.hasNext_bitz1p_k$()) {
      var element = _iterator__ex2g4s_1.next_20eer_k$();
      var list = toList_0(element);
      addAll(destination_1, list);
    }
    var destination_2 = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
    var _iterator__ex2g4s_2 = destination_1.iterator_jk1svi_k$();
    while (_iterator__ex2g4s_2.hasNext_bitz1p_k$()) {
      var element_0 = _iterator__ex2g4s_2.next_20eer_k$();
      var width = element_0.component1_7eebsc_k$();
      var height = element_0.component2_7eebsb_k$();
      var tmp_0;
      var tmp_1;
      if (Math.max(width, height) <= 20000.0) {
        tmp_1 = width > 0;
      } else {
        tmp_1 = false;
      }
      if (tmp_1) {
        tmp_0 = height > 0;
      } else {
        tmp_0 = false;
      }
      if (tmp_0) {
        destination_2.add_utx5q5_k$(element_0);
      }
    }
    var tries = destination_2;
    var tmp$ret$13;
    $l$block: {
      var _iterator__ex2g4s_3 = tries.iterator_jk1svi_k$();
      while (_iterator__ex2g4s_3.hasNext_bitz1p_k$()) {
        var element_1 = _iterator__ex2g4s_3.next_20eer_k$();
        var width_0 = element_1.component1_7eebsc_k$();
        var height_0 = element_1.component2_7eebsb_k$();
        var tmp_2;
        var containsLower = room.minWidth_1 - 0.01;
        if (width_0 <= room.maxWidth_1 + 0.01 ? containsLower <= width_0 : false) {
          var containsLower_0 = room.minHeight_1 - 0.01;
          tmp_2 = height_0 <= room.maxHeight_1 + 0.01 ? containsLower_0 <= height_0 : false;
        } else {
          tmp_2 = false;
        }
        if (tmp_2) {
          tmp$ret$13 = element_1;
          break $l$block;
        }
      }
      tmp$ret$13 = null;
    }
    var fitting = tmp$ret$13;
    var tmp_3;
    if (!(fitting == null)) {
      tmp_3 = $this$wrapped;
    } else {
      tmp_3 = $this$wrapped.drawnBy_7j0j77_k$(Modifiers$wrapped$lambda$lambda);
    }
    var noted = tmp_3;
    var tmp2_safe_receiver = fitting == null ? firstOrNull(tries) : fitting;
    var tmp_4;
    if (tmp2_safe_receiver == null) {
      tmp_4 = null;
    } else {
      var width_1 = tmp2_safe_receiver.component1_7eebsc_k$();
      var height_1 = tmp2_safe_receiver.component2_7eebsb_k$();
      tmp_4 = room.fixed_vby2xi_k$(width_1, height_1);
    }
    var tmp3_elvis_lhs = tmp_4;
    return noted.measure_luen6c_k$(tmp3_elvis_lhs == null ? room : tmp3_elvis_lhs);
  };
}
function Modifiers$wrapped$lambda_5($step, $inner) {
  return (room) => {
    var tmp;
    if (get_string(getOrNull_1($step, 1)) === 'width') {
      tmp = room.fixed$default_50vks2_k$(room.width_h0xe6_k$($inner.measure_luen6c_k$(new Constraints(VOID, VOID, VOID, room.maxHeight_1, true)).width_1));
    } else {
      tmp = room.fixed$default_50vks2_k$(VOID, room.height_21djpr_k$($inner.measure_luen6c_k$(new Constraints(VOID, room.maxWidth_1, VOID, VOID, true)).height_1));
    }
    return tmp;
  };
}
function Modifiers$wrapped$lambda_6($isRightToLeft, $step) {
  return ($this$wrapped, room) => {
    var it = $this$wrapped.measure_luen6c_k$(room);
    var tmp0_elvis_lhs = wrapped$number($step, 1);
    var tmp = (tmp0_elvis_lhs == null ? 0.0 : tmp0_elvis_lhs) * ($isRightToLeft && !wrapped$isOn($step, 3) ? -1 : 1);
    var tmp1_elvis_lhs = wrapped$number($step, 2);
    return holding(it.width_1, it.height_1, listOf(new Placed(it, tmp, tmp1_elvis_lhs == null ? 0.0 : tmp1_elvis_lhs)));
  };
}
function Modifiers$wrapped$lambda_7($paint, $step, $isRightToLeft) {
  return (pass, box, draw) => {
    var place = equals(wrapped$shape($step, $isRightToLeft, 2), Companion_getInstance_29().Rectangle_1) ? pass.toEdge_ntpsfs_k$(box) : box;
    var tmp = pass.outline_bz33gr_k$(wrapped$shape($step, $isRightToLeft, 2), place);
    var tmp_0;
    if ($paint instanceof Mesh_0) {
      tmp_0 = place;
    } else {
      tmp_0 = box;
    }
    pass.plate_3d04rf_k$(tmp, pass.fill$default_c2reza_k$($paint, tmp_0));
    draw();
    return Unit_instance;
  };
}
function Modifiers$wrapped$lambda_8($paint, $step, $isRightToLeft) {
  return (pass, box, draw) => {
    draw();
    var tmp = wrapped$shape($step, $isRightToLeft, 3);
    var tmp_0 = pass.fill$default_c2reza_k$($paint, box);
    var tmp0_elvis_lhs = wrapped$side($step, 1);
    var a = tmp0_elvis_lhs == null ? 1.0 : tmp0_elvis_lhs;
    var tmp$ret$0 = Math.min(a, 200.0);
    pass.strokeInside_lf9b5k_k$(tmp, box, tmp_0, new Stroke(tmp$ret$0));
    return Unit_instance;
  };
}
function Modifiers$wrapped$lambda_9($step, $isRightToLeft) {
  return (pass, box, draw) => {
    pass.clipped_ycr04n_k$(pass.outline_bz33gr_k$(wrapped$shape($step, $isRightToLeft, 1), box), draw);
    return Unit_instance;
  };
}
function Modifiers$wrapped$lambda$lambda_0($pass, $edge, $shadow) {
  return () => {
    $pass.shape$default_tljjya_k$($edge, $shadow.color_1);
    return Unit_instance;
  };
}
function Modifiers$wrapped$lambda_10($inside, $step, $isRightToLeft) {
  return (pass, box, draw) => {
    var shadow = new Shadow_0($inside.color_98f464_k$(getOrNull_1($step, 2)), wrapped$number($step, 3), wrapped$number($step, 4), wrapped$number($step, 5));
    var tmp = wrapped$shape($step, $isRightToLeft, 1);
    var tmp_0 = Companion_instance_18.moved_51y92r_k$(shadow.x_1, shadow.y_1);
    var tmp0_elvis_lhs = wrapped$number($step, 6);
    var edge = pass.outline_bz33gr_k$(tmp, tmp_0.map_f9vb5w_k$(grown(box, tmp0_elvis_lhs == null ? 0.0 : tmp0_elvis_lhs)));
    var tmp_1;
    if (shadow.radius_1 > 0) {
      var tmp_2 = shadow.radius_1 / 2;
      pass.blurred_14flsm_k$(tmp_2, Modifiers$wrapped$lambda$lambda_0(pass, edge, shadow));
      tmp_1 = Unit_instance;
    } else {
      pass.shape$default_tljjya_k$(edge, shadow.color_1);
      tmp_1 = Unit_instance;
    }
    draw();
    return Unit_instance;
  };
}
function Modifiers$wrapped$lambda_11($it) {
  return (pass, _unused_var__etf5q3, draw) => {
    var tmp;
    if ($it > 0) {
      pass.faded_gj7ers_k$($it, draw);
      tmp = Unit_instance;
    }
    return Unit_instance;
  };
}
function Modifiers$wrapped$lambda_12($it) {
  return (pass, box, draw) => {
    pass.transformed_21mzru_k$(Companion_instance_18.around_79v178_k$(box, Companion_instance_18.rotated_a7ovan_k$($it % 360)), draw);
    return Unit_instance;
  };
}
function Modifiers$wrapped$lambda_13($step) {
  return (pass, box, draw) => {
    var tmp = Companion_instance_18;
    var tmp_0 = Companion_instance_18;
    var tmp0_elvis_lhs = wrapped$number($step, 1);
    var tmp_1 = coerceIn(tmp0_elvis_lhs == null ? 1.0 : tmp0_elvis_lhs, -100.0, 100.0);
    var tmp1_elvis_lhs = wrapped$number($step, 2);
    pass.transformed_21mzru_k$(tmp.around_79v178_k$(box, tmp_0.scaled_y2xbfq_k$(tmp_1, coerceIn(tmp1_elvis_lhs == null ? 1.0 : tmp1_elvis_lhs, -100.0, 100.0))), draw);
    return Unit_instance;
  };
}
function Modifiers$wrapped$lambda_14($it) {
  return (pass, _unused_var__etf5q3, draw) => {
    var a = $it;
    var tmp$ret$0 = Math.min(a, 200.0);
    pass.blurred_14flsm_k$(tmp$ret$0, draw);
    return Unit_instance;
  };
}
function invoke$held($isHeld, least, most, from, to_0) {
  var tmp0 = least == null ? 0.0 : least;
  var b = most == null ? Infinity : most;
  var tmp = Math.min(tmp0, b);
  var _destruct__k2r9zo = to(tmp, most == null ? Infinity : most);
  var low = _destruct__k2r9zo.component1_7eebsc_k$();
  var high = _destruct__k2r9zo.component2_7eebsb_k$();
  var tmp_0;
  if ($isHeld) {
    tmp_0 = to(coerceIn(low, from, to_0), coerceIn(high, from, to_0));
  } else {
    var tmp_1;
    if (least == null) {
      tmp_1 = Math.min(from, high);
    } else {
      tmp_1 = low;
    }
    var tmp_2 = tmp_1;
    var tmp_3;
    if (most == null) {
      tmp_3 = Math.max(to_0, low);
    } else {
      tmp_3 = high;
    }
    tmp_0 = to(tmp_2, tmp_3);
  }
  return tmp_0;
}
function Modifiers$sized$lambda$lambda($own) {
  return (pass, x, y) => {
    $own.draw_1(pass, x, y);
    pass.judgeRoom_qpk27s_k$('a part with a set size', boxAt(x, y, $own.width_1, $own.height_1));
    return Unit_instance;
  };
}
function Modifiers$sized$lambda($minWidth, $maxWidth, $minHeight, $maxHeight, $isHeld, $shows) {
  return ($this$wrapped, room) => {
    var _destruct__k2r9zo = to(invoke$held($isHeld, $minWidth, $maxWidth, room.minWidth_1, room.maxWidth_1), invoke$held($isHeld, $minHeight, $maxHeight, room.minHeight_1, room.maxHeight_1));
    var across = _destruct__k2r9zo.component1_7eebsc_k$();
    var down = _destruct__k2r9zo.component2_7eebsb_k$();
    var own = $this$wrapped.measure_luen6c_k$(new Constraints(across.first_1, across.second_1, down.first_1, down.second_1, room.isIntrinsic_1));
    var tmp;
    var tmp_0;
    if (!$isHeld || !$shows) {
      tmp_0 = true;
    } else {
      var this_0 = $minWidth;
      var tmp_1;
      if (this_0 == $maxWidth) {
        tmp_1 = this_0;
      } else {
        tmp_1 = null;
      }
      var tmp0_elvis_lhs = tmp_1;
      var tmp_2 = tmp0_elvis_lhs == null ? 0.0 : tmp0_elvis_lhs;
      var this_1 = $minHeight;
      var tmp_3;
      if (this_1 == $maxHeight) {
        tmp_3 = this_1;
      } else {
        tmp_3 = null;
      }
      var tmp1_elvis_lhs = tmp_3;
      tmp_0 = !room.squeezes_b72gf_k$(tmp_2, tmp1_elvis_lhs == null ? 0.0 : tmp1_elvis_lhs);
    }
    if (tmp_0) {
      return own;
    }
    var tmp_4 = own.squeezed_1 + 1 | 0;
    return new Measured(own.width_1, own.height_1, own.baseline_1, tmp_4, Modifiers$sized$lambda$lambda(own));
  };
}
function pill($this, notice, canvas) {
  var room = grown(canvas, -8.0);
  var ink = notice.offer_1 == null ? $this.colors_1.text_1 : $this.colors_1.page_1;
  var this_0 = listOf_0([11.0, 10.5, 10.0, 9.5]);
  var destination = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(this_0, 10));
  var _iterator__ex2g4s = this_0.iterator_jk1svi_k$();
  while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
    var item = _iterator__ex2g4s.next_20eer_k$();
    var tmp;
    if ($this.isTextLarge_1) {
      var b = 11 / $this.textGrowth_1;
      tmp = Math.max(item, b);
    } else {
      tmp = item;
    }
    var tmp$ret$2 = tmp;
    destination.add_utx5q5_k$(tmp$ret$2);
  }
  var sizes = destination;
  var tmp0_safe_receiver = notice.short_1;
  var tmp_0;
  if (tmp0_safe_receiver == null) {
    tmp_0 = null;
  } else {
    var tmp_1;
    if (pill$fitting(pill$forms(sizes, $this, notice, ink, notice.line_1), room) == null) {
      tmp_1 = tmp0_safe_receiver;
    } else {
      tmp_1 = null;
    }
    tmp_0 = tmp_1;
  }
  var short = tmp_0;
  var tmp1_safe_receiver = notice.offer_1;
  var tmp_2;
  if (tmp1_safe_receiver == null) {
    tmp_2 = null;
  } else {
    var this_1 = notice.line_1;
    var tmp_3;
    if (notice.offersLine_1) {
      tmp_3 = this_1;
    } else {
      tmp_3 = null;
    }
    var tmp$ret$8 = tmp_3;
    var this_2 = listOfNotNull([tmp$ret$8, tmp1_safe_receiver]);
    var destination_0 = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(this_2, 10));
    var _iterator__ex2g4s_0 = this_2.iterator_jk1svi_k$();
    while (_iterator__ex2g4s_0.hasNext_bitz1p_k$()) {
      var item_0 = _iterator__ex2g4s_0.next_20eer_k$();
      var tmp$ret$12 = pill$offer($this, ink, notice, item_0);
      destination_0.add_utx5q5_k$(tmp$ret$12);
    }
    var tmp0_elvis_lhs = pill$fitting(destination_0, room);
    tmp_2 = tmp0_elvis_lhs == null ? last(destination_0) : tmp0_elvis_lhs;
  }
  var tmp2_elvis_lhs = tmp_2;
  var tmp_4;
  if (tmp2_elvis_lhs == null) {
    var $this$run = pill$forms(sizes, $this, notice, ink, short == null ? notice.line_1 : short);
    var tmp0_elvis_lhs_0 = pill$fitting($this$run, room);
    tmp_4 = tmp0_elvis_lhs_0 == null ? short == null ? first($this$run) : last($this$run) : tmp0_elvis_lhs_0;
  } else {
    tmp_4 = tmp2_elvis_lhs;
  }
  var view = tmp_4;
  var a = get_width(room);
  var tmp_5 = Math.max(a, 0.0);
  var a_0 = get_height(room) / 2;
  var tmp$ret$18 = Math.max(a_0, 0.0);
  var pill = view.measure_luen6c_k$(new Constraints(VOID, tmp_5, VOID, tmp$ret$18));
  return new Pill(pill, boxAt(get_centerX(room) - pill.width_1 / 2, room.bottom_1 - pill.height_1, pill.width_1, pill.height_1), short);
}
function bare($this, notice, pass) {
  var canvas = pass.bounds_1;
  var beside = stack($this, true, 8.0, 0.5, [bare$icon($this, notice, 20.0), text($this, notice.line_1, 12.0, 600, $this.colors_1.text_1, 'Start')]).padded$default_8hpv9b_k$(16.0, 8.0, 16.0, 8.0);
  var tmp;
  if (get_width(canvas) >= 2 * get_height(canvas)) {
    var $this$run = beside.measure_luen6c_k$(new Constraints(VOID, get_width(canvas)));
    tmp = ($this$run.height_1 <= get_height(canvas) && $this$run.squeezed_1 === 0);
  } else {
    tmp = false;
  }
  var fits = tmp;
  var tmp_0;
  if (fits) {
    tmp_0 = beside;
  } else {
    var this_0 = bare$icon($this, notice, 28.0);
    var tmp0 = pass.notes_1;
    var element = 'the notice has no room for words';
    tmp0.add_utx5q5_k$(element);
    tmp_0 = this_0;
  }
  return tmp_0;
}
function tell($this, notice, pass, box, short, draw) {
  short = short === VOID ? null : short;
  pass.heard_yr84c2_k$(NoticeViews$tell$lambda($this, pass, draw));
  var tmp;
  if (notice.takesTap_1) {
    tmp = short;
  } else {
    tmp = null;
  }
  var tmp$ret$0 = tmp;
  var words = bounded(joinToString_0(listOfNotNull([tmp$ret$0, notice.get_words_j0u8w0_k$()])), 500);
  if (notice.takesTap_1) {
    var tmp0_safe_receiver = pass.area_hn2p7p_k$(box, Companion_getInstance_20().pillShape_1, words, Notice_instance, emptyList());
    if (tmp0_safe_receiver == null)
      null;
    else {
      pass.taps_1.add_utx5q5_k$(tmp0_safe_receiver);
    }
  } else {
    pass.say$default_spnk3r_k$(box, words, true);
  }
}
function stack($this, isRow, space, across, parts) {
  var tmp = new Arrangement(space);
  var this_0 = filterNotNull(parts);
  var destination = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(this_0, 10));
  var _iterator__ex2g4s = this_0.iterator_jk1svi_k$();
  while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
    var item = _iterator__ex2g4s.next_20eer_k$();
    var tmp$ret$2 = new Part(item);
    destination.add_utx5q5_k$(tmp$ret$2);
  }
  return stack_0($this.services_1, isRow, tmp, across, $this.isRightToLeft_1, destination);
}
function text($this, words, size, weight, color, align, maxLines) {
  maxLines = maxLines === VOID ? 2147483647 : maxLines;
  return (new TextView($this.services_1, words, new TextLook(new Font($this.services_1.grown_1(size, $this.textGrowth_1), weight, Face_App_getInstance()), get_paint(color), align, $this.isRightToLeft_1, VOID, maxLines, VOID, Overflow_Ellipsis_getInstance(), VOID, VOID, VOID, VOID, VOID, VOID, size))).view_1;
}
var Companion_instance_20;
function Companion_getInstance_20() {
  if (Companion_instance_20 === VOID)
    new Companion_20();
  return Companion_instance_20;
}
function pill$icon(this$0, $notice, ink, side) {
  return icon(this$0.services_1, $notice.icon_1, false, get_paint(ink), this$0.isRightToLeft_1, VOID, side * this$0.textGrowth_1);
}
function pill$line(this$0, ink, words, size, icon) {
  icon = icon === VOID ? null : icon;
  return stack(this$0, true, 4.0, 0.5, [icon, text(this$0, words, size, 400, ink, 'Start')]).padded$default_8hpv9b_k$(8.0, 4.0, 8.0, 4.0);
}
function pill$forms(sizes, this$0, $notice, ink, words) {
  var tmp = listOf(pill$line(this$0, ink, words, 11.0, pill$icon(this$0, $notice, ink, 13.0)));
  var destination = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(sizes, 10));
  var _iterator__ex2g4s = sizes.iterator_jk1svi_k$();
  while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
    var item = _iterator__ex2g4s.next_20eer_k$();
    var tmp$ret$2 = pill$line(this$0, ink, words, item);
    destination.add_utx5q5_k$(tmp$ret$2);
  }
  return plus_0(tmp, destination);
}
function pill$fitting(_this__u8e3s4, room) {
  var tmp$ret$0;
  $l$block: {
    var _iterator__ex2g4s = _this__u8e3s4.iterator_jk1svi_k$();
    while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
      var element = _iterator__ex2g4s.next_20eer_k$();
      if (element.measure_luen6c_k$(new Constraints()).width_1 <= get_width(room)) {
        tmp$ret$0 = element;
        break $l$block;
      }
    }
    tmp$ret$0 = null;
  }
  return tmp$ret$0;
}
function pill$offer(this$0, ink, $notice, words) {
  return stack(this$0, true, 6.0, 0.5, [pill$icon(this$0, $notice, ink, 15.0), text(this$0, words, 13.0, 600, ink, 'Start', 1)]).padded_qxywwl_k$(10.0, 6.0, 13.0, 6.0, this$0.isRightToLeft_1);
}
function NoticeViews$drawOverPicture$lambda($pill, $pass, $box) {
  return () => {
    $pill.draw_1($pass, $box.left_1, $box.top_1);
    return Unit_instance;
  };
}
function NoticeViews$drawInPlaceOfWidget$lambda(this$0, $notice, $pass, $canvas) {
  return () => {
    bare(this$0, $notice, $pass).drawIn_w6ctnu_k$($pass, $canvas);
    return Unit_instance;
  };
}
function drawInPlaceOfWidget$words(this$0, $notice, line, detail) {
  var tmp = text(this$0, $notice.line_1, line, 600, this$0.colors_1.text_1, 'Center');
  var tmp0_safe_receiver = $notice.detail_1;
  var tmp_0;
  if (tmp0_safe_receiver == null) {
    tmp_0 = null;
  } else {
    tmp_0 = text(this$0, tmp0_safe_receiver, detail, 400, this$0.colors_1.secondaryText_1, 'Center');
  }
  return stack(this$0, false, 4.0, 0.5, [tmp, tmp_0]);
}
function drawInPlaceOfWidget$padded(isSmall, view) {
  var it = isSmall ? 12.0 : 24.0;
  return view.padded$default_8hpv9b_k$(it, 16.0, it, 16.0);
}
function NoticeViews$drawInPlaceOfWidget$lambda_0($pass, this$0) {
  return (_unused_var__etf5q3, box, draw) => {
    $pass.shape$default_tljjya_k$($pass.outline_bz33gr_k$(Rounded_0.new_com_anthropic_claude_madewidget_bitmaprenderer_tree_ShapeKind_Rounded_f0ulz2_k$(24.0), box), this$0.colors_1.text_1);
    draw();
    return Unit_instance;
  };
}
function NoticeViews$drawInPlaceOfWidget$lambda_1($content, $pass, $canvas) {
  return () => {
    $content.drawIn_w6ctnu_k$($pass, $canvas);
    return Unit_instance;
  };
}
function bare$icon(this$0, $notice, side) {
  return icon(this$0.services_1, $notice.icon_1, false, get_paint(this$0.colors_1.text_1), this$0.isRightToLeft_1, VOID, side);
}
function NoticeViews$tell$lambda(this$0, $pass, $draw) {
  return () => {
    var tmp;
    if (this$0.isTapped_1) {
      $pass.paled_jkolt2_k$(0.4, $draw);
      tmp = Unit_instance;
    } else {
      tmp = $draw();
    }
    return Unit_instance;
  };
}
function of$share(name) {
  var tmp0_safe_receiver = Companion_getInstance_27().of_ml0nxs_k$(name);
  var tmp;
  if (tmp0_safe_receiver == null) {
    tmp = null;
  } else {
    var tmp0_elvis_lhs = tmp0_safe_receiver.x_1;
    tmp = tmp0_elvis_lhs == null ? tmp0_safe_receiver.y_1 : tmp0_elvis_lhs;
  }
  var tmp1_elvis_lhs = tmp;
  return tmp1_elvis_lhs == null ? 0.0 : tmp1_elvis_lhs;
}
function spaced($this, total, sizes) {
  var _destruct__k2r9zo = to(0.0, 0.0);
  var taken = _destruct__k2r9zo.component1_7eebsc_k$();
  var last = _destruct__k2r9zo.component2_7eebsb_k$();
  var destination = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(sizes, 10));
  var _iterator__ex2g4s = sizes.iterator_jk1svi_k$();
  while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
    var item = _iterator__ex2g4s.next_20eer_k$();
    var tmp0 = taken;
    var b = total - item;
    var this_0 = Math.min(tmp0, b);
    var tmp0_0 = $this.space_1;
    var b_0 = total - this_0 - item;
    last = Math.min(tmp0_0, b_0);
    taken = this_0 + item + last;
    destination.add_utx5q5_k$(this_0);
  }
  var places = destination;
  var destination_0 = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(places, 10));
  var _iterator__ex2g4s_0 = places.iterator_jk1svi_k$();
  while (_iterator__ex2g4s_0.hasNext_bitz1p_k$()) {
    var item_0 = _iterator__ex2g4s_0.next_20eer_k$();
    var a = total - taken + last;
    var tmp$ret$9 = item_0 + Math.max(a, 0.0) * $this.group_1;
    destination_0.add_utx5q5_k$(tmp$ret$9);
  }
  return destination_0;
}
var Companion_instance_21;
function Companion_getInstance_21() {
  return Companion_instance_21;
}
function fromLeft(_this__u8e3s4, isRightToLeft) {
  return isRightToLeft ? 1 - _this__u8e3s4 : _this__u8e3s4;
}
function stack_0(_this__u8e3s4, isRow, arrangement, across, isRightToLeft, parts) {
  return new View(_this__u8e3s4.budget_1, stack$lambda(isRow, parts, arrangement, across, isRightToLeft));
}
function layers(_this__u8e3s4, align, passesLeastSize, isRightToLeft, parts) {
  return new View(_this__u8e3s4.budget_1, layers$lambda(parts, passesLeastSize, align, isRightToLeft));
}
function invoke$measured(_this__u8e3s4, line, $isRow, least, most) {
  var it = line.copy$default_6v5nxh_k$(least, most, 0.0);
  var tmp$ret$0 = $isRow ? it : it.get_flipped_bhstpj_k$();
  return _this__u8e3s4.view_1.measure_luen6c_k$(tmp$ret$0);
}
function invoke$long(_this__u8e3s4, $isRow) {
  return $isRow ? _this__u8e3s4.width_1 : _this__u8e3s4.height_1;
}
function invoke$wide(_this__u8e3s4, $isRow) {
  return $isRow ? _this__u8e3s4.height_1 : _this__u8e3s4.width_1;
}
function stack$lambda($isRow, $parts, $arrangement, $across, $isRightToLeft) {
  return (room) => {
    var line = $isRow ? room : room.get_flipped_bhstpj_k$();
    var _destruct__k2r9zo = to(0.0, 0.0);
    var fixed = _destruct__k2r9zo.component1_7eebsc_k$();
    var lastSpace = _destruct__k2r9zo.component2_7eebsb_k$();
    var this_0 = $parts;
    var destination = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(this_0, 10));
    var _iterator__ex2g4s = this_0.iterator_jk1svi_k$();
    while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
      var item = _iterator__ex2g4s.next_20eer_k$();
      var tmp;
      if (item.weight_1 === 0.0) {
        tmp = item;
      } else {
        tmp = null;
      }
      var tmp0_safe_receiver = tmp;
      var tmp_0;
      if (tmp0_safe_receiver == null) {
        tmp_0 = null;
      } else {
        var a = line.maxWidth_1 - fixed;
        var tmp$ret$5 = Math.max(a, 0.0);
        tmp_0 = invoke$measured(tmp0_safe_receiver, line, $isRow, 0.0, tmp$ret$5);
      }
      var tmp1_safe_receiver = tmp_0;
      var tmp_1;
      if (tmp1_safe_receiver == null) {
        tmp_1 = null;
      } else {
        var tmp0 = $arrangement.space_1;
        var a_0 = line.maxWidth_1 - fixed - invoke$long(tmp1_safe_receiver, $isRow);
        var b = Math.max(a_0, 0.0);
        lastSpace = Math.min(tmp0, b);
        fixed = fixed + (invoke$long(tmp1_safe_receiver, $isRow) + lastSpace);
        tmp_1 = tmp1_safe_receiver;
      }
      var tmp$ret$2 = tmp_1;
      destination.add_utx5q5_k$(tmp$ret$2);
    }
    var unweighted = destination;
    var tmp0_0 = $parts;
    var destination_0 = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
    var _iterator__ex2g4s_0 = tmp0_0.iterator_jk1svi_k$();
    while (_iterator__ex2g4s_0.hasNext_bitz1p_k$()) {
      var element = _iterator__ex2g4s_0.next_20eer_k$();
      if (element.weight_1 > 0) {
        destination_0.add_utx5q5_k$(element);
      }
    }
    var weighted = destination_0;
    var gaps = $arrangement.space_1 * (weighted.get_size_woubt6_k$() - 1 | 0);
    var tmp_2;
    if (isFinite(line.maxWidth_1) || !line.isIntrinsic_1) {
      var a_1 = (isFinite(line.maxWidth_1) ? line.maxWidth_1 : line.minWidth_1) - fixed - gaps;
      var tmp_3 = Math.max(a_1, 0.0);
      var destination_1 = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(weighted, 10));
      var _iterator__ex2g4s_1 = weighted.iterator_jk1svi_k$();
      while (_iterator__ex2g4s_1.hasNext_bitz1p_k$()) {
        var item_0 = _iterator__ex2g4s_1.next_20eer_k$();
        var tmp$ret$16 = item_0.weight_1;
        destination_1.add_utx5q5_k$(tmp$ret$16);
      }
      tmp_2 = tmp_3 / sum_0(destination_1);
    } else {
      var tmp$ret$17;
      $l$block: {
        var iterator = weighted.iterator_jk1svi_k$();
        if (!iterator.hasNext_bitz1p_k$()) {
          tmp$ret$17 = null;
          break $l$block;
        }
        var it = iterator.next_20eer_k$();
        var maxValue = invoke$long(invoke$measured(it, line, $isRow, 0.0, Infinity), $isRow) / it.weight_1;
        while (iterator.hasNext_bitz1p_k$()) {
          var it_0 = iterator.next_20eer_k$();
          var v = invoke$long(invoke$measured(it_0, line, $isRow, 0.0, Infinity), $isRow) / it_0.weight_1;
          var a_2 = maxValue;
          maxValue = Math.max(a_2, v);
        }
        tmp$ret$17 = maxValue;
      }
      var tmp0_elvis_lhs = tmp$ret$17;
      tmp_2 = tmp0_elvis_lhs == null ? 0.0 : tmp0_elvis_lhs;
    }
    var unit = tmp_2;
    var this_1 = $parts;
    var first = this_1.iterator_jk1svi_k$();
    var second = unweighted.iterator_jk1svi_k$();
    var tmp0_1 = collectionSizeOrDefault(this_1, 10);
    var b_0 = collectionSizeOrDefault(unweighted, 10);
    var tmp$ret$22 = Math.min(tmp0_1, b_0);
    var list = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(tmp$ret$22);
    while (first.hasNext_bitz1p_k$() && second.hasNext_bitz1p_k$()) {
      var tmp0_2 = first.next_20eer_k$();
      var tmp0_elvis_lhs_0 = second.next_20eer_k$();
      var tmp_4;
      if (tmp0_elvis_lhs_0 == null) {
        var a_3 = unit * tmp0_2.weight_1;
        var it_1 = Math.min(a_3, 1000000.0);
        tmp_4 = invoke$measured(tmp0_2, line, $isRow, tmp0_2.fillsWeight_1 ? it_1 : 0.0, it_1);
      } else {
        tmp_4 = tmp0_elvis_lhs_0;
      }
      var tmp$ret$23 = tmp_4;
      list.add_utx5q5_k$(tmp$ret$23);
    }
    var sizes = list;
    var tmp_5;
    if (weighted.isEmpty_y1axqb_k$()) {
      tmp_5 = -lastSpace;
    } else {
      var destination_2 = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
      var index = 0;
      var _iterator__ex2g4s_2 = sizes.iterator_jk1svi_k$();
      while (_iterator__ex2g4s_2.hasNext_bitz1p_k$()) {
        var item_1 = _iterator__ex2g4s_2.next_20eer_k$();
        var _unary__edvuaz = index;
        index = _unary__edvuaz + 1 | 0;
        var index_0 = checkIndexOverflow(_unary__edvuaz);
        if ($parts.get_c1px32_k$(index_0).weight_1 > 0) {
          destination_2.add_utx5q5_k$(item_1);
        }
      }
      var destination_3 = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(destination_2, 10));
      var _iterator__ex2g4s_3 = destination_2.iterator_jk1svi_k$();
      while (_iterator__ex2g4s_3.hasNext_bitz1p_k$()) {
        var item_2 = _iterator__ex2g4s_3.next_20eer_k$();
        var tmp$ret$34 = invoke$long(item_2, $isRow);
        destination_3.add_utx5q5_k$(tmp$ret$34);
      }
      var tmp_6 = sum_0(destination_3) + gaps;
      var a_4 = line.maxWidth_1 - fixed;
      var tmp$ret$35 = Math.max(a_4, 0.0);
      tmp_5 = coerceIn(tmp_6, 0.0, tmp$ret$35);
    }
    var shared = tmp_5;
    var destination_4 = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
    var index_1 = 0;
    var _iterator__ex2g4s_4 = sizes.iterator_jk1svi_k$();
    while (_iterator__ex2g4s_4.hasNext_bitz1p_k$()) {
      var item_3 = _iterator__ex2g4s_4.next_20eer_k$();
      var _unary__edvuaz_0 = index_1;
      index_1 = _unary__edvuaz_0 + 1 | 0;
      var index_2 = checkIndexOverflow(_unary__edvuaz_0);
      if ($isRow && $parts.get_c1px32_k$(index_2).isOnBaseline_1 && !(item_3.baseline_1 == null)) {
        destination_4.add_utx5q5_k$(item_3);
      }
    }
    var onBaseline = destination_4;
    var tmp$ret$41;
    $l$block_0: {
      var iterator_0 = onBaseline.iterator_jk1svi_k$();
      if (!iterator_0.hasNext_bitz1p_k$()) {
        tmp$ret$41 = null;
        break $l$block_0;
      }
      var tmp0_elvis_lhs_1 = iterator_0.next_20eer_k$().baseline_1;
      var a_5 = tmp0_elvis_lhs_1 == null ? 0.0 : tmp0_elvis_lhs_1;
      var maxValue_0 = Math.max(a_5, 0.0);
      while (iterator_0.hasNext_bitz1p_k$()) {
        var tmp0_elvis_lhs_2 = iterator_0.next_20eer_k$().baseline_1;
        var a_6 = tmp0_elvis_lhs_2 == null ? 0.0 : tmp0_elvis_lhs_2;
        var v_0 = Math.max(a_6, 0.0);
        var a_7 = maxValue_0;
        maxValue_0 = Math.max(a_7, v_0);
      }
      tmp$ret$41 = maxValue_0;
    }
    var tmp1_elvis_lhs = tmp$ret$41;
    var above = tmp1_elvis_lhs == null ? 0.0 : tmp1_elvis_lhs;
    var tmp0_3 = fixed + shared;
    var b_1 = line.minWidth_1;
    var long = Math.max(tmp0_3, b_1);
    var tmp$ret$48;
    $l$block_1: {
      var iterator_1 = sizes.iterator_jk1svi_k$();
      if (!iterator_1.hasNext_bitz1p_k$()) {
        tmp$ret$48 = null;
        break $l$block_1;
      }
      var it_2 = iterator_1.next_20eer_k$();
      var maxValue_1 = invoke$wide(it_2, $isRow);
      while (iterator_1.hasNext_bitz1p_k$()) {
        var it_3 = iterator_1.next_20eer_k$();
        var v_1 = invoke$wide(it_3, $isRow);
        var a_8 = maxValue_1;
        maxValue_1 = Math.max(a_8, v_1);
      }
      tmp$ret$48 = maxValue_1;
    }
    var tmp2_elvis_lhs = tmp$ret$48;
    var tmp0_4 = tmp2_elvis_lhs == null ? 0.0 : tmp2_elvis_lhs;
    var tmp2 = line.minHeight_1;
    var tmp$ret$52;
    $l$block_2: {
      var iterator_2 = onBaseline.iterator_jk1svi_k$();
      if (!iterator_2.hasNext_bitz1p_k$()) {
        tmp$ret$52 = null;
        break $l$block_2;
      }
      var it_4 = iterator_2.next_20eer_k$();
      var tmp0_elvis_lhs_3 = it_4.baseline_1;
      var a_9 = it_4.height_1 - (tmp0_elvis_lhs_3 == null ? 0.0 : tmp0_elvis_lhs_3);
      var maxValue_2 = Math.max(a_9, 0.0);
      while (iterator_2.hasNext_bitz1p_k$()) {
        var it_5 = iterator_2.next_20eer_k$();
        var tmp0_elvis_lhs_4 = it_5.baseline_1;
        var a_10 = it_5.height_1 - (tmp0_elvis_lhs_4 == null ? 0.0 : tmp0_elvis_lhs_4);
        var v_2 = Math.max(a_10, 0.0);
        var a_11 = maxValue_2;
        maxValue_2 = Math.max(a_11, v_2);
      }
      tmp$ret$52 = maxValue_2;
    }
    var tmp3_elvis_lhs = tmp$ret$52;
    var c = above + (tmp3_elvis_lhs == null ? 0.0 : tmp3_elvis_lhs);
    var wide = Math.max(tmp0_4, tmp2, c);
    var destination_5 = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(sizes, 10));
    var _iterator__ex2g4s_5 = sizes.iterator_jk1svi_k$();
    while (_iterator__ex2g4s_5.hasNext_bitz1p_k$()) {
      var item_4 = _iterator__ex2g4s_5.next_20eer_k$();
      var tmp$ret$61 = invoke$long(item_4, $isRow);
      destination_5.add_utx5q5_k$(tmp$ret$61);
    }
    var places = $arrangement.places_d079cj_k$(long, destination_5);
    var destination_6 = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(sizes, 10));
    var index_3 = 0;
    var _iterator__ex2g4s_6 = sizes.iterator_jk1svi_k$();
    while (_iterator__ex2g4s_6.hasNext_bitz1p_k$()) {
      var item_5 = _iterator__ex2g4s_6.next_20eer_k$();
      var _unary__edvuaz_1 = index_3;
      index_3 = _unary__edvuaz_1 + 1 | 0;
      var index_4 = checkIndexOverflow(_unary__edvuaz_1);
      var part = $parts.get_c1px32_k$(index_4);
      var tmp_7;
      if ($isRow) {
        var tmp_8;
        if (part.isOnBaseline_1) {
          var tmp0_safe_receiver_0 = item_5.baseline_1;
          var tmp_9;
          if (tmp0_safe_receiver_0 == null) {
            tmp_9 = null;
          } else {
            tmp_9 = above - tmp0_safe_receiver_0;
          }
          var tmp1_elvis_lhs_0 = tmp_9;
          tmp_8 = tmp1_elvis_lhs_0 == null ? 0.0 : tmp1_elvis_lhs_0;
        } else {
          var tmp_10 = wide - item_5.height_1;
          var tmp2_safe_receiver = part.align_1;
          var tmp3_elvis_lhs_0 = tmp2_safe_receiver == null ? null : tmp2_safe_receiver.y_1;
          tmp_8 = tmp_10 * (tmp3_elvis_lhs_0 == null ? $across : tmp3_elvis_lhs_0);
        }
        var top = tmp_8;
        tmp_7 = new Placed(item_5, $isRightToLeft ? long - places.get_c1px32_k$(index_4) - item_5.width_1 : places.get_c1px32_k$(index_4), top);
      } else {
        var tmp_11 = wide - item_5.width_1;
        var tmp4_safe_receiver = part.align_1;
        var tmp5_elvis_lhs = tmp4_safe_receiver == null ? null : tmp4_safe_receiver.x_1;
        tmp_7 = new Placed(item_5, tmp_11 * fromLeft(tmp5_elvis_lhs == null ? $across : tmp5_elvis_lhs, $isRightToLeft), places.get_c1px32_k$(index_4));
      }
      var tmp$ret$64 = tmp_7;
      destination_6.add_utx5q5_k$(tmp$ret$64);
    }
    var placed = destination_6;
    return $isRow ? holding(long, wide, placed) : holding(wide, long, placed);
  };
}
function layers$lambda($parts, $passesLeastSize, $align, $isRightToLeft) {
  return (room) => {
    var this_0 = $parts;
    var destination = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(this_0, 10));
    var _iterator__ex2g4s = this_0.iterator_jk1svi_k$();
    while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
      var item = _iterator__ex2g4s.next_20eer_k$();
      var tmp;
      if (!item.matchesParent_1) {
        tmp = item;
      } else {
        tmp = null;
      }
      var tmp0_safe_receiver = tmp;
      var tmp1_safe_receiver = tmp0_safe_receiver == null ? null : tmp0_safe_receiver.view_1;
      var tmp$ret$2 = tmp1_safe_receiver == null ? null : tmp1_safe_receiver.measure_luen6c_k$($passesLeastSize ? room : room.get_loose_iusghh_k$());
      destination.add_utx5q5_k$(tmp$ret$2);
    }
    var own = destination;
    var tmp0 = room.minWidth_1;
    var tmp$ret$5;
    $l$block: {
      var iterator = own.iterator_jk1svi_k$();
      if (!iterator.hasNext_bitz1p_k$()) {
        tmp$ret$5 = null;
        break $l$block;
      }
      var tmp0_safe_receiver_0 = iterator.next_20eer_k$();
      var tmp1_elvis_lhs = tmp0_safe_receiver_0 == null ? null : tmp0_safe_receiver_0.width_1;
      var maxValue = tmp1_elvis_lhs == null ? 0.0 : tmp1_elvis_lhs;
      while (iterator.hasNext_bitz1p_k$()) {
        var tmp0_safe_receiver_1 = iterator.next_20eer_k$();
        var tmp1_elvis_lhs_0 = tmp0_safe_receiver_1 == null ? null : tmp0_safe_receiver_1.width_1;
        var v = tmp1_elvis_lhs_0 == null ? 0.0 : tmp1_elvis_lhs_0;
        var a = maxValue;
        maxValue = Math.max(a, v);
      }
      tmp$ret$5 = maxValue;
    }
    var tmp0_elvis_lhs = tmp$ret$5;
    var b = tmp0_elvis_lhs == null ? 0.0 : tmp0_elvis_lhs;
    var width = Math.max(tmp0, b);
    var tmp0_0 = room.minHeight_1;
    var tmp$ret$10;
    $l$block_0: {
      var iterator_0 = own.iterator_jk1svi_k$();
      if (!iterator_0.hasNext_bitz1p_k$()) {
        tmp$ret$10 = null;
        break $l$block_0;
      }
      var tmp0_safe_receiver_2 = iterator_0.next_20eer_k$();
      var tmp1_elvis_lhs_1 = tmp0_safe_receiver_2 == null ? null : tmp0_safe_receiver_2.height_1;
      var maxValue_0 = tmp1_elvis_lhs_1 == null ? 0.0 : tmp1_elvis_lhs_1;
      while (iterator_0.hasNext_bitz1p_k$()) {
        var tmp0_safe_receiver_3 = iterator_0.next_20eer_k$();
        var tmp1_elvis_lhs_2 = tmp0_safe_receiver_3 == null ? null : tmp0_safe_receiver_3.height_1;
        var v_0 = tmp1_elvis_lhs_2 == null ? 0.0 : tmp1_elvis_lhs_2;
        var a_0 = maxValue_0;
        maxValue_0 = Math.max(a_0, v_0);
      }
      tmp$ret$10 = maxValue_0;
    }
    var tmp1_elvis_lhs_3 = tmp$ret$10;
    var b_0 = tmp1_elvis_lhs_3 == null ? 0.0 : tmp1_elvis_lhs_3;
    var height = Math.max(tmp0_0, b_0);
    var this_1 = $parts;
    var first = this_1.iterator_jk1svi_k$();
    var second = own.iterator_jk1svi_k$();
    var tmp0_1 = collectionSizeOrDefault(this_1, 10);
    var b_1 = collectionSizeOrDefault(own, 10);
    var tmp$ret$16 = Math.min(tmp0_1, b_1);
    var list = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(tmp$ret$16);
    while (first.hasNext_bitz1p_k$() && second.hasNext_bitz1p_k$()) {
      var tmp0_2 = first.next_20eer_k$();
      var tmp0_elvis_lhs_0 = second.next_20eer_k$();
      var measured = tmp0_elvis_lhs_0 == null ? tmp0_2.view_1.measure_luen6c_k$(room.fixed_vby2xi_k$(width, height)) : tmp0_elvis_lhs_0;
      var tmp_0;
      if (tmp0_2.matchesParent_1) {
        tmp_0 = Companion_getInstance_27().Center_1;
      } else {
        var tmp1_elvis_lhs_4 = tmp0_2.align_1;
        tmp_0 = tmp1_elvis_lhs_4 == null ? $align : tmp1_elvis_lhs_4;
      }
      var at = tmp_0;
      var tmp_1 = width - measured.width_1;
      var tmp2_elvis_lhs = at.x_1;
      var tmp_2 = tmp_1 * fromLeft(tmp2_elvis_lhs == null ? 0.0 : tmp2_elvis_lhs, $isRightToLeft);
      var tmp_3 = height - measured.height_1;
      var tmp3_elvis_lhs = at.y_1;
      var tmp$ret$17 = new Placed(measured, tmp_2, tmp_3 * (tmp3_elvis_lhs == null ? 0.0 : tmp3_elvis_lhs));
      list.add_utx5q5_k$(tmp$ret$17);
    }
    return holding(width, height, list);
  };
}
function runs(_this__u8e3s4, action) {
  var tmp;
  if (!(action == null)) {
    var tmp_0 = _this__u8e3s4.target_1;
    var tmp0_safe_receiver = tmp_0 instanceof Act ? tmp_0 : null;
    tmp = equals(tmp0_safe_receiver == null ? null : tmp0_safe_receiver.action_1, action);
  } else {
    tmp = false;
  }
  return tmp;
}
var static_init_called_7;
function static_init_7() {
  if (static_init_called_7)
    return Unit_instance;
  static_init_called_7 = true;
  Overflow_Clip_instance = new Overflow('Clip', 0);
  Overflow_Ellipsis_instance = new Overflow('Ellipsis', 1);
  Overflow_Visible_instance = new Overflow('Visible', 2);
}
var Overflow_Clip_instance;
var Overflow_Ellipsis_instance;
var Overflow_Visible_instance;
function values_2() {
  static_init_7();
  return [Overflow_Clip_getInstance(), Overflow_Ellipsis_getInstance(), Overflow_Visible_getInstance()];
}
function get_entries_2() {
  static_init_7();
  if ($ENTRIES_2 == null)
    $ENTRIES_2 = enumEntries(values_2());
  return $ENTRIES_2;
}
var $ENTRIES_2;
function Overflow_Clip_getInstance() {
  static_init_7();
  return Overflow_Clip_instance;
}
function Overflow_Ellipsis_getInstance() {
  static_init_7();
  return Overflow_Ellipsis_instance;
}
function Overflow_Visible_getInstance() {
  static_init_7();
  return Overflow_Visible_instance;
}
function _get_shaped__qif0o($this) {
  var tmp0 = $this.shaped$delegate_1;
  var tmp = KProperty1;
  return tmp0.get_value_j01efc_k$();
}
function _get_ascent__pw84mp($this) {
  return _get_shaped__qif0o($this).ascent_1 + $this.margin_1;
}
function _get_ownLine__8r1j61($this) {
  return _get_ascent__pw84mp($this) + _get_shaped__qif0o($this).descent_1 + 2 * $this.margin_1;
}
function _get_line__d9to7r($this) {
  var tmp0_safe_receiver = $this.look_1.lineHeight_1;
  var tmp1_safe_receiver = tmp0_safe_receiver == null ? null : tmp0_safe_receiver * $this.look_1.font_1.size_1;
  var tmp;
  if (tmp1_safe_receiver == null) {
    tmp = null;
  } else {
    var tmp_0;
    if ($this.margin_1 > 0) {
      var b = _get_ownLine__8r1j61($this);
      tmp_0 = Math.max(tmp1_safe_receiver, b);
    } else {
      tmp_0 = tmp1_safe_receiver;
    }
    tmp = tmp_0;
  }
  var tmp2_elvis_lhs = tmp;
  return tmp2_elvis_lhs == null ? _get_ownLine__8r1j61($this) : tmp2_elvis_lhs;
}
function _get_reach__bya8g2($this) {
  var tmp0 = $this.reach$delegate_1;
  var tmp = KProperty1;
  return tmp0.get_value_j01efc_k$();
}
function _get_inkEnds__v6t54d($this) {
  var tmp0 = $this.inkEnds$delegate_1;
  var tmp = KProperty1;
  return tmp0.get_value_j01efc_k$();
}
function _get_widest__b2i7zd($this) {
  var tmp0 = $this.widest$delegate_1;
  var tmp = KProperty1;
  return tmp0.get_value_j01efc_k$();
}
function heightOf($this, lines, scale) {
  var tmp = lines * _get_line__d9to7r($this);
  var a = _get_ownLine__8r1j61($this) - _get_line__d9to7r($this);
  return (tmp + Math.max(a, 0.0)) * scale;
}
function baselineOf($this, index, scale) {
  var tmp = index * _get_line__d9to7r($this) + _get_ascent__pw84mp($this);
  var a = _get_line__d9to7r($this) - _get_ownLine__8r1j61($this);
  return (tmp + Math.max(a, 0.0) / 2) * scale;
}
function draw_0($this, pass, box, laid, block, isClipped) {
  if (isBlank($this.text_1))
    return Unit_instance;
  var font = $this.look_1.font_1.copy$default_z9rxmo_k$($this.look_1.font_1.size_1 * block.scale_1);
  var this_0 = block.lines_1;
  var destination = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(this_0, 10));
  var _iterator__ex2g4s = this_0.iterator_jk1svi_k$();
  while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
    var item = _iterator__ex2g4s.next_20eer_k$();
    var tmp$ret$2 = box.left_1 + (laid - item.width_1) * $this.look_1.get_leftShare_xwa5ch_k$();
    destination.add_utx5q5_k$(tmp$ret$2);
  }
  var lefts = destination;
  var ink = new Box(min_0(lefts), box.top_1 + baselineOf($this, 0, block.scale_1) - font.size_1 * 0.7, min_0(lefts) + block.width_1, box.top_1 + baselineOf($this, get_lastIndex_0(block.lines_1), block.scale_1));
  var tmp0 = $this.look_1.sp_1;
  var b = font.size_1;
  var tmp = Math.min(tmp0, b);
  var a = pass.get_scale_iyf28x_k$();
  var isSmall = tmp * Math.min(a, 1.0) < (font.weight_1 >= 700 ? 14 : 18);
  var fill = pass.ink$default_e0xa8i_k$($this.look_1.paint_1, ink, box, isSmall && $this.services_1.raisesSmallText_1);
  if (!($this.path_1 == null) && block.lines_1.get_size_woubt6_k$() === 1 && !block.isCut_1) {
    pass.noteNeighbor_a0kk8t_k$($this.path_1, ink, fill, $this.look_1.sp_1);
  }
  var tmp_0;
  var tmp_1;
  var tmp_2;
  var tmp3_safe_receiver = $this.clock_1;
  if ((tmp3_safe_receiver == null ? null : tmp3_safe_receiver.isLive_1) === true) {
    tmp_2 = !isClipped;
  } else {
    tmp_2 = false;
  }
  if (tmp_2) {
    tmp_1 = $this.look_1.paint_1.get_colors_c05661_k$().get_size_woubt6_k$() === 1;
  } else {
    tmp_1 = false;
  }
  if (tmp_1) {
    tmp_0 = pass.liveTimer_ayykcz_k$(box, boxAt(ink.left_1, ink.bottom_1 - _get_ascent__pw84mp($this) * block.scale_1, get_width(ink), _get_ownLine__8r1j61($this) * block.scale_1), font, fill, $this.look_1.get_leftShare_xwa5ch_k$(), $this.clock_1);
  } else {
    tmp_0 = false;
  }
  if (tmp_0) {
    var tmp0_safe_receiver = $this.clock_1.endsAt_1;
    if (tmp0_safe_receiver == null)
      null;
    else {
      pass.redrawAt_474fje_k$(tmp0_safe_receiver);
    }
    var tmp1_safe_receiver = $this.look_1.name_1;
    var tmp_3;
    if (tmp1_safe_receiver == null) {
      tmp_3 = null;
    } else {
      pass.say$default_spnk3r_k$(box, tmp1_safe_receiver, false);
      tmp_3 = Unit_instance;
    }
    var tmp2_elvis_lhs = tmp_3;
    return tmp2_elvis_lhs == null ? Unit_instance : tmp2_elvis_lhs;
  }
  if (pass.shows$default_lhrml3_k$(box)) {
    var tmp4_safe_receiver = $this.clock_1;
    var tmp5_safe_receiver = tmp4_safe_receiver == null ? null : tmp4_safe_receiver.staleAt_1;
    if (tmp5_safe_receiver == null)
      null;
    else {
      pass.redrawAt_474fje_k$(tmp5_safe_receiver);
    }
  }
  var marks = pass.get_marks_iv3db1_k$();
  var seen = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
  if ($this.look_1.shadow_1 == null) {
    draw$lines(block, box, $this, lefts, font, fill, pass, seen);
  } else {
    pass.shadowed_jkz5yp_k$($this.look_1.shadow_1.color_1, $this.look_1.shadow_1.radius_1, $this.look_1.shadow_1.x_1, $this.look_1.shadow_1.y_1, TextView$draw$lines$ref(block, box, $this, lefts, font, fill, pass, seen));
  }
  if (block.isCut_1 || isClipped) {
    var tmp0_0 = pass.notes_1;
    var element = 'a text of ' + $this.text_1.length + ' characters is cut';
    tmp0_0.add_utx5q5_k$(element);
  } else if (block.isTooWide_1) {
    var tmp0_1 = pass.notes_1;
    var element_0 = 'a text of ' + $this.text_1.length + ' characters is too wide';
    tmp0_1.add_utx5q5_k$(element_0);
  }
  var tmp_4 = get_width(box);
  var a_0 = block.width_1;
  var a_1 = tmp_4 / Math.max(a_0, 1.0);
  var tmp_5 = Math.min(a_1, 1.0);
  var tmp_6;
  if (isClipped) {
    var a_2 = get_height(box) / heightOf($this, block.lines_1.get_size_woubt6_k$(), block.scale_1);
    tmp_6 = Math.min(a_2, 1.0);
  } else {
    tmp_6 = 1.0;
  }
  var share = tmp_5 * tmp_6;
  if (!($this.path_1 == null)) {
    var tmp0_2 = pass.shown_1;
    var tmp2 = $this.path_1;
    var sum = 0;
    var _iterator__ex2g4s_0 = block.lines_1.iterator_jk1svi_k$();
    while (_iterator__ex2g4s_0.hasNext_bitz1p_k$()) {
      var element_1 = _iterator__ex2g4s_0.next_20eer_k$();
      var tmp_7 = sum;
      var count = 0;
      var indexedObject = element_1.text_1;
      var inductionVariable = 0;
      while (inductionVariable < charSequenceLength(indexedObject)) {
        var element_2 = charSequenceGet(indexedObject, inductionVariable);
        inductionVariable = inductionVariable + 1 | 0;
        if (!isWhitespace(element_2)) {
          count = count + 1 | 0;
        }
      }
      sum = tmp_7 + count | 0;
    }
    var value = sum * share;
    tmp0_2.put_4fpzoq_k$(tmp2, value);
  }
  if (pass.isPastEdge_k42aef_k$(box)) {
    var tmp0_3 = pass.notes_1;
    var element_3 = 'a text of ' + $this.text_1.length + ' characters reaches past the edge';
    tmp0_3.add_utx5q5_k$(element_3);
  }
  var isDrawn = pass.get_marks_iv3db1_k$() > marks;
  if (isDrawn) {
    pass.judgeEdge_uwx8x6_k$('a text', ink);
  }
  if (isDrawn || (isClipped && pass.shows_vkzl9r_k$(grown(box, 1.0), true))) {
    var isDotted = block.isCut_1 && $this.look_1.overflow_1.equals(Overflow_Ellipsis_getInstance());
    if (block.isCut_1 || isClipped) {
      var tmp0_4 = pass.cuts_1;
      var tmp_8 = (isDotted ? 'ends in dots' : 'is cut off') + '. Give it more room, fewer words, smaller type or `autoSize`';
      var tmp_9;
      if (isDotted && !isClipped) {
        var tmp$ret$23;
        $l$block_1: {
          var tmp_10;
          if (isInterface(seen, Collection)) {
            tmp_10 = seen.isEmpty_y1axqb_k$();
          } else {
            tmp_10 = false;
          }
          if (tmp_10) {
            tmp$ret$23 = false;
            break $l$block_1;
          }
          var _iterator__ex2g4s_1 = seen.iterator_jk1svi_k$();
          while (_iterator__ex2g4s_1.hasNext_bitz1p_k$()) {
            var element_4 = _iterator__ex2g4s_1.next_20eer_k$();
            var tmp$ret$25;
            $l$block_0: {
              var inductionVariable_0 = 0;
              while (inductionVariable_0 < charSequenceLength(element_4)) {
                var element_5 = charSequenceGet(element_4, inductionVariable_0);
                inductionVariable_0 = inductionVariable_0 + 1 | 0;
                if (isLetterOrDigit(element_5)) {
                  tmp$ret$25 = true;
                  break $l$block_0;
                }
              }
              tmp$ret$25 = false;
            }
            if (tmp$ret$25) {
              tmp$ret$23 = true;
              break $l$block_1;
            }
          }
          tmp$ret$23 = false;
        }
        tmp_9 = tmp$ret$23;
      } else {
        tmp_9 = false;
      }
      var element_6 = new LayoutCut(tmp_8, $this.text_1, tmp_9);
      tmp0_4.add_utx5q5_k$(element_6);
    }
    if (block.breaksAWord_1) {
      var tmp_11;
      var tmp_12 = seen.get_size_woubt6_k$();
      var tmp0_5 = block.lines_1;
      var tmp$ret$28;
      $l$block_2: {
        var tmp_13;
        if (isInterface(tmp0_5, Collection)) {
          tmp_13 = tmp0_5.isEmpty_y1axqb_k$();
        } else {
          tmp_13 = false;
        }
        if (tmp_13) {
          tmp$ret$28 = 0;
          break $l$block_2;
        }
        var count_0 = 0;
        var _iterator__ex2g4s_2 = tmp0_5.iterator_jk1svi_k$();
        while (_iterator__ex2g4s_2.hasNext_bitz1p_k$()) {
          var element_7 = _iterator__ex2g4s_2.next_20eer_k$();
          var this_1 = element_7.text_1;
          if (charSequenceLength(this_1) > 0) {
            count_0 = count_0 + 1 | 0;
            checkCountOverflow(count_0);
          }
        }
        tmp$ret$28 = count_0;
      }
      if (tmp_12 === tmp$ret$28) {
        var tmp0_6 = $this.text_1;
        var tmp$ret$31;
        $l$block_3: {
          var inductionVariable_1 = 0;
          while (inductionVariable_1 < charSequenceLength(tmp0_6)) {
            var element_8 = charSequenceGet(tmp0_6, inductionVariable_1);
            inductionVariable_1 = inductionVariable_1 + 1 | 0;
            if (isDigit(element_8)) {
              tmp$ret$31 = false;
              break $l$block_3;
            }
          }
          tmp$ret$31 = true;
        }
        tmp_11 = tmp$ret$31;
      } else {
        tmp_11 = false;
      }
      var isAllThere = tmp_11;
      var tmp0_7 = pass.cuts_1;
      var element_9 = new LayoutCut('has a word that is broken in its middle. Give it more width, smaller type or `autoSize`', $this.text_1, isAllThere);
      tmp0_7.add_utx5q5_k$(element_9);
    }
  }
  if (!isDrawn)
    return Unit_instance;
  var tmp6_elvis_lhs = $this.look_1.spoken_1;
  var spoken = tmp6_elvis_lhs == null ? joinToString_0(listOfNotNull([$this.look_1.name_1, $this.text_1])) : tmp6_elvis_lhs;
  var isWhole = seen.get_size_woubt6_k$() === block.lines_1.get_size_woubt6_k$() && !block.isCut_1 && contains_2(spoken, $this.text_1);
  if (pass.isInControl_1 && !isWhole) {
    var tmp7_safe_receiver = $this.look_1.spoken_1;
    if (tmp7_safe_receiver == null)
      null;
    else {
      pass.say$default_spnk3r_k$(with_0(box, ink), tmp7_safe_receiver, false);
    }
  }
  var words = pass.isInControl_1 && !isWhole ? joinToString_0(seen, ' ') : spoken;
  var tmp_14;
  if (block.isCut_1) {
    var tmp_15 = seen.get_size_woubt6_k$();
    var tmp0_8 = block.lines_1;
    var tmp$ret$36;
    $l$block_4: {
      var tmp_16;
      if (isInterface(tmp0_8, Collection)) {
        tmp_16 = tmp0_8.isEmpty_y1axqb_k$();
      } else {
        tmp_16 = false;
      }
      if (tmp_16) {
        tmp$ret$36 = 0;
        break $l$block_4;
      }
      var count_1 = 0;
      var _iterator__ex2g4s_3 = tmp0_8.iterator_jk1svi_k$();
      while (_iterator__ex2g4s_3.hasNext_bitz1p_k$()) {
        var element_10 = _iterator__ex2g4s_3.next_20eer_k$();
        var this_2 = element_10.text_1;
        if (charSequenceLength(this_2) > 0) {
          count_1 = count_1 + 1 | 0;
          checkCountOverflow(count_1);
        }
      }
      tmp$ret$36 = count_1;
    }
    tmp_14 = tmp_15 === tmp$ret$36;
  } else {
    tmp_14 = false;
  }
  var lacksOnlyItsEnd = tmp_14;
  var tmp_17 = with_0(box, ink);
  var tmp_18 = _get_ownLine__8r1j61($this) * block.scale_1;
  var tmp_19;
  if (lacksOnlyItsEnd) {
    var tmp_20;
    if (contains_2(spoken, $this.text_1)) {
      tmp_20 = spoken;
    } else {
      tmp_20 = null;
    }
    var tmp8_elvis_lhs = tmp_20;
    tmp_19 = tmp8_elvis_lhs == null ? $this.text_1 : tmp8_elvis_lhs;
  } else {
    tmp_19 = words;
  }
  pass.say_fi9yg8_k$(tmp_17, words, true, tmp_18, tmp_19);
}
function wrap($this, scale, width, mostLines) {
  if (!$this.services_1.budget_1.spend_w6o5i_k$(1 + ($this.text_1.length / 4 | 0) | 0))
    return new TextBlock(scale, listOf(new TextLine('', 0.0)), true);
  var room = (width + 0.35) / scale;
  var breaks = _get_shaped__qif0o($this).breaks_1;
  var lines = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
  var isTooWide = false;
  var breaksAWord = false;
  var start = 0;
  var paragraphEnd = -1;
  var isRightToLeft = {_v: false};
  var nextBreak = 0;
  while (true) {
    if (paragraphEnd < start) {
      var it = indexOf_1($this.text_1, _Char___init__impl__6a9atx(10), start);
      paragraphEnd = it < 0 ? $this.text_1.length : it;
      var tmp0_elvis_lhs = firstStrongIsRightToLeft(substring($this.text_1, start, paragraphEnd));
      isRightToLeft._v = tmp0_elvis_lhs == null ? $this.look_1.isRightToLeft_1 : tmp0_elvis_lhs;
    }
    var isLastParagraph = inkEnd($this, start, $this.text_1.length) <= paragraphEnd;
    var end = inkWidth($this, start, paragraphEnd) <= room ? paragraphEnd : start;
    var isLastLine = lines.get_size_woubt6_k$() === (mostLines - 1 | 0);
    if (isLastLine && $this.look_1.overflow_1.equals(Overflow_Ellipsis_getInstance()) && !(end === paragraphEnd && isLastParagraph)) {
      var ellipsis = sum($this.services_1.measurer_1.shape_3cp7zk_k$('\u2026', $this.look_1.font_1).advances_1);
      var kept = wrap$line($this, scale, isRightToLeft, start, longestRun($this, start, paragraphEnd, room, ellipsis));
      return new TextBlock(scale, plus(lines, new TextLine(kept.text_1 + '\u2026', kept.width_1 + ellipsis * scale, isRightToLeft._v)), true, isTooWide, breaksAWord);
    }
    $l$loop: while (end < paragraphEnd && nextBreak < breaks.length) {
      var candidate = breaks[nextBreak];
      if (candidate > start && (candidate >= paragraphEnd || inkWidth($this, start, candidate) > room))
        break $l$loop;
      var a = end;
      end = Math.max(a, candidate);
      nextBreak = nextBreak + 1 | 0;
    }
    if (end === start && end < paragraphEnd) {
      isTooWide = true;
      var tmp0 = longestRun($this, start, paragraphEnd, room);
      var tmp0_0 = numberRangeToNumber(start + 1 | 0, paragraphEnd);
      var tmp$ret$4;
      $l$block: {
        var inductionVariable = tmp0_0.first_1;
        var last = tmp0_0.last_1;
        if (inductionVariable <= last)
          do {
            var element = inductionVariable;
            inductionVariable = inductionVariable + 1 | 0;
            var it_0 = element;
            if (it_0 === paragraphEnd || startsACharacter($this, it_0)) {
              tmp$ret$4 = element;
              break $l$block;
            }
          }
           while (!(element === last));
        throw NoSuchElementException.new_kotlin_NoSuchElementException_eborbh_k$('Collection contains no element matching the predicate.');
      }
      var b = tmp$ret$4;
      end = Math.max(tmp0, b);
      if (end < paragraphEnd && !isWhitespace(charCodeAt($this.text_1, end - 1 | 0)) && !isWhitespace(charCodeAt($this.text_1, end)) && !(getOrNull(breaks, nextBreak) === end))
        breaksAWord = true;
    }
    var element_0 = wrap$line($this, scale, isRightToLeft, start, end);
    lines.add_utx5q5_k$(element_0);
    var isAll = end === paragraphEnd && isLastParagraph;
    if (isAll || isLastLine)
      return new TextBlock(scale, lines, !isAll, isTooWide, breaksAWord && isAll);
    start = end === paragraphEnd ? end + 1 | 0 : end;
  }
}
function inkEnd($this, from, to) {
  var b = _get_inkEnds__v6t54d($this)[to];
  return Math.max(from, b);
}
function inkWidth($this, from, to) {
  return _get_reach__bya8g2($this)[inkEnd($this, from, to)] - _get_reach__bya8g2($this)[from];
}
function startsACharacter($this, index) {
  return index === $this.text_1.length || !(_get_shaped__qif0o($this).advances_1[index] === 0.0);
}
function longestRun($this, from, limit, room, beside) {
  beside = beside === VOID ? 0.0 : beside;
  var tmp = asSequence(numberRangeToNumber(from + 1 | 0, limit));
  var last = null;
  var _iterator__ex2g4s = takeWhile(tmp, TextView$longestRun$lambda($this, from, beside, room)).iterator_jk1svi_k$();
  while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
    var element = _iterator__ex2g4s.next_20eer_k$();
    if (startsACharacter($this, element)) {
      last = element;
    }
  }
  var tmp0_elvis_lhs = last;
  return tmp0_elvis_lhs == null ? from : tmp0_elvis_lhs;
}
function TextView$shaped$delegate$lambda(this$0) {
  return () => this$0.services_1.measurer_1.shape_3cp7zk_k$(this$0.text_1, this$0.look_1.font_1);
}
function TextView$_get_shaped_$ref_z3xsg9() {
  return constructCallableReference((p0) => _get_shaped__qif0o(p0), 1, 0, 6);
}
function TextView$reach$delegate$lambda(this$0) {
  return () => {
    var this_0 = new Float32Array(this$0.text_1.length + 1 | 0);
    var inductionVariable = 0;
    var last = charSequenceLength(this$0.text_1) - 1 | 0;
    if (inductionVariable <= last)
      do {
        var index = inductionVariable;
        inductionVariable = inductionVariable + 1 | 0;
        this_0[index + 1 | 0] = this_0[index] + _get_shaped__qif0o(this$0).advances_1[index];
      }
       while (inductionVariable <= last);
    return this_0;
  };
}
function TextView$_get_reach_$ref_brooez() {
  return constructCallableReference((p0) => _get_reach__bya8g2(p0), 1, 0, 7);
}
function TextView$inkEnds$delegate$lambda(this$0) {
  return () => {
    var this_0 = new Int32Array(this$0.text_1.length + 1 | 0);
    var inductionVariable = 0;
    var last = charSequenceLength(this$0.text_1) - 1 | 0;
    if (inductionVariable <= last)
      do {
        var index = inductionVariable;
        inductionVariable = inductionVariable + 1 | 0;
        this_0[index + 1 | 0] = isWhitespace(charCodeAt(this$0.text_1, index)) ? this_0[index] : index + 1 | 0;
      }
       while (inductionVariable <= last);
    return this_0;
  };
}
function TextView$_get_inkEnds_$ref_bebxkg() {
  return constructCallableReference((p0) => _get_inkEnds__v6t54d(p0), 1, 0, 8);
}
function TextView$widest$delegate$lambda(this$0) {
  return () => {
    var tmp0_safe_receiver = this$0.clock_1;
    var tmp1_safe_receiver = tmp0_safe_receiver == null ? null : tmp0_safe_receiver.samples_1;
    var tmp;
    if (tmp1_safe_receiver == null) {
      tmp = null;
    } else {
      var iterator = tmp1_safe_receiver.iterator_jk1svi_k$();
      if (!iterator.hasNext_bitz1p_k$())
        throw NoSuchElementException.new_kotlin_NoSuchElementException_wy3d4q_k$();
      var it = iterator.next_20eer_k$();
      var maxValue = sum(this$0.services_1.measurer_1.shape_3cp7zk_k$(it, this$0.look_1.font_1).advances_1);
      while (iterator.hasNext_bitz1p_k$()) {
        var it_0 = iterator.next_20eer_k$();
        var v = sum(this$0.services_1.measurer_1.shape_3cp7zk_k$(it_0, this$0.look_1.font_1).advances_1);
        var a = maxValue;
        maxValue = Math.max(a, v);
      }
      tmp = maxValue;
    }
    var tmp2_elvis_lhs = tmp;
    var tmp_0;
    if (tmp2_elvis_lhs == null) {
      var tmp_1 = listOf(-1);
      var tmp0 = get_indices_1(this$0.text_1);
      var destination = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
      var inductionVariable = tmp0.first_1;
      var last = tmp0.last_1;
      if (inductionVariable <= last)
        do {
          var element = inductionVariable;
          inductionVariable = inductionVariable + 1 | 0;
          var it_1 = element;
          if (charCodeAt(this$0.text_1, it_1) === _Char___init__impl__6a9atx(10)) {
            destination.add_utx5q5_k$(element);
          }
        }
         while (!(element === last));
      var tmp0_0 = plus(plus_0(tmp_1, destination), this$0.text_1.length);
      var tmp$ret$7;
      $l$block: {
        var iterator_0 = tmp0_0.iterator_jk1svi_k$();
        if (!iterator_0.hasNext_bitz1p_k$()) {
          tmp$ret$7 = emptyList();
          break $l$block;
        }
        var result = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
        var current = iterator_0.next_20eer_k$();
        while (iterator_0.hasNext_bitz1p_k$()) {
          var next = iterator_0.next_20eer_k$();
          var from = current;
          var tmp$ret$9 = _get_reach__bya8g2(this$0)[next] - _get_reach__bya8g2(this$0)[from + 1 | 0];
          result.add_utx5q5_k$(tmp$ret$9);
          current = next;
        }
        tmp$ret$7 = result;
      }
      tmp_0 = max_0(tmp$ret$7);
    } else {
      tmp_0 = tmp2_elvis_lhs;
    }
    return tmp_0;
  };
}
function TextView$_get_widest_$ref_3g12s8() {
  return constructCallableReference((p0) => _get_widest__b2i7zd(p0), 1, 0, 9);
}
function invoke$widthAt(this$0, isDotted, $room, scale) {
  var a = _get_widest__b2i7zd(this$0) * scale;
  var it = Math.max(a, 0.0);
  var tmp;
  if (this$0.look_1.wraps_1 || isDotted) {
    tmp = $room.width_h0xe6_k$(it);
  } else {
    var b = $room.minWidth_1;
    tmp = Math.max(it, b);
  }
  return tmp;
}
function invoke$at(isDotted, $room, this$0, scale) {
  var tmp;
  if (isDotted && isFinite($room.maxHeight_1)) {
    var tmp_0 = $room.maxHeight_1 + 0.6 - heightOf(this$0, 0, scale);
    var a = _get_line__d9to7r(this$0) * scale;
    var x = tmp_0 / Math.max(a, 0.1);
    var b = Math.floor(x);
    var tmp$ret$2 = Math.max(1.0, b);
    tmp = numberToInt(tmp$ret$2);
  } else {
    tmp = 2147483647;
  }
  var byHeight = tmp;
  var tmp_1 = this$0.look_1.wraps_1 || isDotted ? invoke$widthAt(this$0, isDotted, $room, scale) : Infinity;
  var tmp_2;
  if (isDotted && !this$0.look_1.wraps_1) {
    tmp_2 = 1;
  } else {
    var a_0 = this$0.look_1.maxLines_1;
    tmp_2 = Math.min(a_0, byHeight);
  }
  return wrap(this$0, scale, tmp_1, tmp_2);
}
function invoke$isTooLarge(_this__u8e3s4, this$0, $room, slack) {
  var tmp;
  if (heightOf(this$0, _this__u8e3s4.lines_1.get_size_woubt6_k$(), _this__u8e3s4.scale_1) > $room.maxHeight_1 + slack) {
    tmp = true;
  } else {
    var tmp0 = _this__u8e3s4.width_1;
    var b = this$0.clock_1 == null ? 0.0 : _get_widest__b2i7zd(this$0) * _this__u8e3s4.scale_1;
    tmp = Math.max(tmp0, b) > $room.maxWidth_1 + 0.6;
  }
  return tmp;
}
function invoke$fits(_this__u8e3s4, this$0, $room) {
  return !_this__u8e3s4.isCut_1 && !_this__u8e3s4.isTooWide_1 && !invoke$isTooLarge(_this__u8e3s4, this$0, $room, 0.6);
}
function invoke$leavesRoom(_this__u8e3s4, this$0, $room) {
  return invoke$fits(_this__u8e3s4, this$0, $room) && (_this__u8e3s4.lines_1.get_size_woubt6_k$() > 1 || this$0.look_1.font_1.size_1 <= this$0.look_1.sp_1 || _this__u8e3s4.width_1 + 6.0 <= $room.maxWidth_1);
}
function TextView$view$lambda$lambda$lambda(this$0, $pass, $box, $laid, $block) {
  return () => {
    draw_0(this$0, $pass, $box, $laid, $block._v, true);
    return Unit_instance;
  };
}
function TextView$view$lambda$lambda($width, $height, $isClipped, this$0, $laid, $block) {
  return (pass, x, y) => {
    var box = boxAt(x, y, $width, $height);
    var tmp;
    if ($isClipped) {
      var tmp_0 = new Rounded(box);
      pass.clipped_ycr04n_k$(tmp_0, TextView$view$lambda$lambda$lambda(this$0, pass, box, $laid, $block));
      tmp = Unit_instance;
    } else {
      draw_0(this$0, pass, box, $laid, $block._v, false);
      tmp = Unit_instance;
    }
    return Unit_instance;
  };
}
function TextView$view$lambda(this$0) {
  return (room) => {
    var isDotted = this$0.look_1.overflow_1.equals(Overflow_Ellipsis_getInstance());
    var block = {_v: invoke$at(isDotted, room, this$0, 1.0)};
    var tmp;
    if (this$0.look_1.minScale_1 < 1 && !invoke$fits(block._v, this$0, room)) {
      block._v = invoke$at(isDotted, room, this$0, this$0.look_1.minScale_1);
      var tooLarge = 1.0;
      var tmp_0;
      if (invoke$fits(block._v, this$0, room)) {
        var inductionVariable = 0;
        if (inductionVariable < 7)
          do {
            var index = inductionVariable;
            inductionVariable = inductionVariable + 1 | 0;
            var it = invoke$at(isDotted, room, this$0, (block._v.scale_1 + tooLarge) / 2);
            if (invoke$leavesRoom(it, this$0, room)) {
              block._v = it;
            } else
              tooLarge = it.scale_1;
          }
           while (inductionVariable < 7);
        tmp_0 = Unit_instance;
      }
      tmp = tmp_0;
    }
    var tmp_1;
    var tmp_2;
    if (!this$0.look_1.overflow_1.equals(Overflow_Visible_getInstance())) {
      var this_0 = this$0.text_1;
      tmp_2 = !isBlank(this_0);
    } else {
      tmp_2 = false;
    }
    if (tmp_2) {
      tmp_1 = invoke$isTooLarge(block._v, this$0, room, this$0.look_1.font_1.size_1 * block._v.scale_1 / 5);
    } else {
      tmp_1 = false;
    }
    var isClipped = tmp_1;
    var tmp_3 = room.width_h0xe6_k$(invoke$widthAt(this$0, isDotted, room, block._v.scale_1));
    var tmp0 = block._v.lines_1.get_size_woubt6_k$();
    var b = this$0.look_1.minLines_1;
    var tmp$ret$5 = Math.max(tmp0, b);
    var _destruct__k2r9zo = to(tmp_3, room.height_21djpr_k$(heightOf(this$0, tmp$ret$5, block._v.scale_1)));
    var width = _destruct__k2r9zo.component1_7eebsc_k$();
    var height = _destruct__k2r9zo.component2_7eebsb_k$();
    var laid = invoke$widthAt(this$0, isDotted, room, block._v.scale_1);
    var tmp_4 = baselineOf(this$0, 0, block._v.scale_1);
    var tmp_5 = isClipped || block._v.breaksAWord_1 ? 1 : 0;
    return new Measured(width, height, tmp_4, tmp_5, TextView$view$lambda$lambda(width, height, isClipped, this$0, laid, block));
  };
}
function draw$lines($block, $box, this$0, lefts, font, fill, $pass, seen) {
  var index = 0;
  var _iterator__ex2g4s = $block.lines_1.iterator_jk1svi_k$();
  while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
    var item = _iterator__ex2g4s.next_20eer_k$();
    var _unary__edvuaz = index;
    index = _unary__edvuaz + 1 | 0;
    var index_0 = checkIndexOverflow(_unary__edvuaz);
    var baseline = $box.top_1 + baselineOf(this$0, index_0, $block.scale_1);
    var op = new Text(item.get_directed_rqg6i7_k$(), lefts.get_c1px32_k$(index_0), baseline, font, fill, contains_2(this$0.look_1.decoration_1, 'LineThrough'), contains_2(this$0.look_1.decoration_1, 'Underline'));
    var before = $pass.get_marks_iv3db1_k$();
    var this_0 = item.text_1;
    if (charSequenceLength(this_0) > 0) {
      $pass.text_1rx96y_k$(op, boxAt(lefts.get_c1px32_k$(index_0), baseline - _get_ascent__pw84mp(this$0) * $block.scale_1, item.width_1, _get_ownLine__8r1j61(this$0) * $block.scale_1));
    }
    if ($pass.get_marks_iv3db1_k$() > before) {
      var element = item.text_1;
      seen.add_utx5q5_k$(element);
    }
  }
  return Unit_instance;
}
function TextView$draw$lines$ref($block, $box, this$0, $lefts, $font, $fill, $pass, $seen) {
  return constructCallableReference(() => {
    draw$lines($block, $box, this$0, $lefts, $font, $fill, $pass, $seen);
    return Unit_instance;
  }, 0, 0, 10, 'lines', [$block, $box, this$0, $lefts, $font, $fill, $pass, $seen]);
}
function wrap$line(this$0, $scale, isRightToLeft, from, to) {
  return new TextLine(substring(this$0.text_1, from, inkEnd(this$0, from, to)), inkWidth(this$0, from, to) * $scale, isRightToLeft._v);
}
function TextView$longestRun$lambda(this$0, $from, $beside, $room) {
  return (it) => _get_reach__bya8g2(this$0)[it] - _get_reach__bya8g2(this$0)[$from] + $beside <= $room;
}
function icon(_this__u8e3s4, name, isBold, paint, isRightToLeft, label, usual) {
  label = label === VOID ? null : label;
  usual = usual === VOID ? 24.0 : usual;
  return new View(_this__u8e3s4.budget_1, icon$lambda(usual, name, paint, isBold, isRightToLeft, label));
}
function icon$lambda$lambda$lambda($pass, $op) {
  return () => {
    $pass.icon_xb9sz2_k$($op);
    return Unit_instance;
  };
}
function icon$lambda$lambda($room, $side, $name, $paint, $isBold, $isRightToLeft, $isSqueezed, $label) {
  return (pass, x, y) => {
    var box = boxAround(x + $room.width_h0xe6_k$($side) / 2, y + $room.height_21djpr_k$($side) / 2, $side / 2);
    var marks = pass.get_marks_iv3db1_k$();
    var op = new Icon($name, box, pass.ink$default_e0xa8i_k$($paint, box, box), $isBold);
    var turns = $isRightToLeft && !($name == null) && (startsWith($name, 'arrow') || startsWith($name, 'caret')) && (contains_2($name, 'Left') || contains_2($name, 'Right'));
    var tmp;
    if (turns) {
      var tmp_0 = Companion_instance_18.mirrored_4jhrfe_k$(get_centerX(box));
      pass.transformed_21mzru_k$(tmp_0, icon$lambda$lambda$lambda(pass, op));
      tmp = Unit_instance;
    } else {
      pass.icon_xb9sz2_k$(op);
      tmp = Unit_instance;
    }
    var tmp_1;
    if (pass.isPastEdge_k42aef_k$(box)) {
      var tmp0 = pass.notes_1;
      var element = 'an icon reaches past the edge';
      tmp0.add_utx5q5_k$(element);
      tmp_1 = Unit_instance;
    }
    var tmp_2;
    if (pass.get_marks_iv3db1_k$() > marks) {
      pass.judgeEdge_uwx8x6_k$('an icon', box);
      tmp_2 = Unit_instance;
    }
    var tmp_3;
    if ($isSqueezed) {
      pass.judgeRoom_qpk27s_k$('an icon', box);
      tmp_3 = Unit_instance;
    }
    var tmp_4;
    if (!($label == null)) {
      pass.say$default_spnk3r_k$(box, $label, false);
      tmp_4 = Unit_instance;
    }
    return Unit_instance;
  };
}
function icon$lambda($usual, $name, $paint, $isBold, $isRightToLeft, $label) {
  return (room) => {
    var tmp0 = room.width_h0xe6_k$($usual);
    var b = room.height_21djpr_k$($usual);
    var side = Math.min(tmp0, b);
    var isSqueezed = room.squeezes_b72gf_k$($usual, $usual);
    var tmp = room.width_h0xe6_k$(side);
    var tmp_0 = room.height_21djpr_k$(side);
    var tmp_1 = isSqueezed ? 1 : 0;
    return new Measured(tmp, tmp_0, VOID, tmp_1, icon$lambda$lambda(room, side, $name, $paint, $isBold, $isRightToLeft, isSqueezed, $label));
  };
}
function Measured$_init_$lambda_32rojp(_unused_var__etf5q3, _unused_var__etf5q3_0, _unused_var__etf5q3_1) {
  return Unit_instance;
}
function holding(width, height, parts) {
  var destination = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
  var _iterator__ex2g4s = parts.iterator_jk1svi_k$();
  while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
    var element = _iterator__ex2g4s.next_20eer_k$();
    var tmp0_safe_receiver = element.part_1.baseline_1;
    var tmp0_safe_receiver_0 = tmp0_safe_receiver == null ? null : tmp0_safe_receiver + element.y_1;
    if (tmp0_safe_receiver_0 == null)
      null;
    else {
      destination.add_utx5q5_k$(tmp0_safe_receiver_0);
    }
  }
  var tmp = minOrNull(destination);
  var sum = 0;
  var _iterator__ex2g4s_0 = parts.iterator_jk1svi_k$();
  while (_iterator__ex2g4s_0.hasNext_bitz1p_k$()) {
    var element_0 = _iterator__ex2g4s_0.next_20eer_k$();
    var tmp_0 = sum;
    sum = tmp_0 + element_0.part_1.squeezed_1 | 0;
  }
  var tmp_1 = sum;
  return new Measured(width, height, tmp, tmp_1, holding$lambda(parts));
}
var Companion_instance_22;
function Companion_getInstance_22() {
  return Companion_instance_22;
}
function own($this, room) {
  return $this.budget_1.spend_w6o5i_k$(1) ? $this.layOut_1(room) : new Measured(0.0, 0.0);
}
function View$wrapped$lambda($around, this$0) {
  return (it) => $around(this$0, it);
}
function View$drawnBy$lambda$lambda$lambda($inner, $pass, $x, $y) {
  return () => {
    $inner.draw_1($pass, $x, $y);
    return Unit_instance;
  };
}
function View$drawnBy$lambda$lambda($effect, $inner) {
  return (pass, x, y) => {
    var tmp = boxAt(x, y, $inner.width_1, $inner.height_1);
    $effect(pass, tmp, View$drawnBy$lambda$lambda$lambda($inner, pass, x, y));
    return Unit_instance;
  };
}
function View$drawnBy$lambda($effect) {
  return ($this$wrapped, room) => {
    var inner = own($this$wrapped, room);
    return new Measured(inner.width_1, inner.height_1, inner.baseline_1, inner.squeezed_1, View$drawnBy$lambda$lambda($effect, inner));
  };
}
function View$padded$lambda($start, $end, $top, $bottom, $isRightToLeft) {
  return ($this$wrapped, room) => {
    var _destruct__k2r9zo = to($start + $end, $top + $bottom);
    var across = _destruct__k2r9zo.component1_7eebsc_k$();
    var down = _destruct__k2r9zo.component2_7eebsb_k$();
    var a = room.minWidth_1 - across;
    var tmp = Math.max(a, 0.0);
    var a_0 = room.maxWidth_1 - across;
    var tmp_0 = Math.max(a_0, 0.0);
    var a_1 = room.minHeight_1 - down;
    var tmp_1 = Math.max(a_1, 0.0);
    var a_2 = room.maxHeight_1 - down;
    var tmp$ret$3 = Math.max(a_2, 0.0);
    var inner = $this$wrapped.measure_luen6c_k$(new Constraints(tmp, tmp_0, tmp_1, tmp$ret$3, room.isIntrinsic_1));
    var width = room.width_h0xe6_k$(inner.width_1 + across);
    return holding(width, room.height_21djpr_k$(inner.height_1 + down), listOf(new Placed(inner, $isRightToLeft ? width - inner.width_1 - $start : $start, $top)));
  };
}
function holding$lambda($parts) {
  return (pass, x, y) => {
    var _iterator__ex2g4s = $parts.iterator_jk1svi_k$();
    while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
      var placed = _iterator__ex2g4s.next_20eer_k$();
      placed.part_1.draw_1(pass, x + placed.x_1, y + placed.y_1);
    }
    return Unit_instance;
  };
}
function _get_sign__ddo3e6($this, $receiver) {
  var tmp;
  var tmp_0;
  if ($receiver.type_1 === 'Icon' && get_label($receiver) == null) {
    var this_0 = get_string($receiver.props_1.get_6bo4tg_k$('contentDescription'));
    tmp_0 = this_0 == null || charSequenceLength(this_0) === 0;
  } else {
    tmp_0 = false;
  }
  if (tmp_0) {
    tmp = $receiver;
  } else {
    tmp = null;
  }
  var tmp_1;
  if (tmp == null) {
    tmp_1 = null;
  } else {
    var tmp0 = mapOf_0([to('add', '+'), to('addLarge', '+'), to('addCircle', '+'), to('minus', '\u2212')]);
    var key = $receiver.string_m28nxz_k$('name');
    tmp_1 = (isInterface(tmp0, KtMap) ? tmp0 : THROW_CCE()).get_wei43m_k$(key);
  }
  return tmp_1;
}
function look($this, style, inside, sp) {
  sp = sp === VOID ? style.size_1 : sp;
  var tmp = inside.font_iy44sf_k$(style, sp);
  var tmp0_elvis_lhs = style.paint_1;
  var tmp_0 = tmp0_elvis_lhs == null ? get_paint(inside.get_ink_18j3ib_k$()) : tmp0_elvis_lhs;
  var tmp1_safe_receiver = style.lineHeight_1;
  return new TextLook(tmp, tmp_0, style.align_1, inside.isRightToLeft_1, tmp1_safe_receiver == null ? null : tmp1_safe_receiver / sp, VOID, VOID, VOID, VOID, VOID, style.decoration_1, style.shadow_1, VOID, VOID, sp);
}
function text_0($this, node, path, inside, label, sign) {
  var _destruct__k2r9zo = to(node.props_1, replace_0(replace_0(bounded(node.text_1), _Char___init__impl__6a9atx(13), _Char___init__impl__6a9atx(32)), _Char___init__impl__6a9atx(9), _Char___init__impl__6a9atx(32)));
  var props = _destruct__k2r9zo.component1_7eebsc_k$();
  var text = _destruct__k2r9zo.component2_7eebsb_k$();
  var style = inside.styleOf_kywu2w_k$(props);
  var tmp0_safe_receiver = get_array(props.get_6bo4tg_k$('autoSize'));
  var tmp;
  if (tmp0_safe_receiver == null) {
    tmp = null;
  } else {
    var destination = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
    var _iterator__ex2g4s = tmp0_safe_receiver.iterator_jk1svi_k$();
    while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
      var element = _iterator__ex2g4s.next_20eer_k$();
      var tmp0_safe_receiver_0 = get_length(element);
      var tmp0_safe_receiver_1 = tmp0_safe_receiver_0 == null ? null : coerceIn(tmp0_safe_receiver_0, 11.0, 1000.0);
      if (tmp0_safe_receiver_1 == null)
        null;
      else {
        destination.add_utx5q5_k$(tmp0_safe_receiver_1);
      }
    }
    tmp = destination;
  }
  var tmp1_safe_receiver = tmp;
  var tmp_0;
  if (tmp1_safe_receiver == null) {
    tmp_0 = null;
  } else {
    var tmp_1;
    if (tmp1_safe_receiver.get_size_woubt6_k$() === 2) {
      tmp_1 = tmp1_safe_receiver;
    } else {
      tmp_1 = null;
    }
    tmp_0 = tmp_1;
  }
  var tmp2_elvis_lhs = tmp_0;
  var _destruct__k2r9zo_0 = tmp2_elvis_lhs == null ? listOf_0([style.size_1, style.size_1]) : tmp2_elvis_lhs;
  var least = _destruct__k2r9zo_0.get_c1px32_k$(0);
  var most = _destruct__k2r9zo_0.get_c1px32_k$(1);
  var tmp3_safe_receiver = firstOrNull_0(text);
  var tmp_2;
  var tmp_3 = tmp3_safe_receiver;
  if ((tmp_3 == null ? null : new Char(tmp_3)) == null) {
    tmp_2 = null;
  } else {
    var tmp_4 = tmp3_safe_receiver;
    var it = (tmp_4 == null ? null : new Char(tmp_4)).value_1;
    tmp_2 = isDigit(it) || get_category(it).equals(CharCategory_CURRENCY_SYMBOL_getInstance());
  }
  var isAmount = tmp_2 === true;
  var tmp_5;
  var tmp_6;
  var tmp4_safe_receiver = inside.viewport_1;
  if ((tmp4_safe_receiver == null ? null : tmp4_safe_receiver.rowsGrow_1) === true) {
    tmp_6 = least === most;
  } else {
    tmp_6 = false;
  }
  if (tmp_6) {
    tmp_5 = inside.points_1(most) / most;
  } else {
    tmp_5 = 1.0;
  }
  var moreLines = tmp_5;
  var tmp_7 = look($this, style, inside, most);
  var tmp5_safe_receiver = style.lineHeight_1;
  var this_0 = tmp5_safe_receiver == null ? null : tmp5_safe_receiver / most;
  var tmp_8;
  var tmp_9;
  var key = 'autoSize';
  if (!(isInterface(props, KtMap) ? props : THROW_CCE()).containsKey_aw81wo_k$(key)) {
    tmp_9 = true;
  } else {
    var key_0 = 'lineHeight';
    tmp_9 = (isInterface(props, KtMap) ? props : THROW_CCE()).containsKey_aw81wo_k$(key_0);
  }
  if (tmp_9) {
    tmp_8 = this_0;
  } else {
    tmp_8 = null;
  }
  var tmp_10 = tmp_8;
  var tmp6_safe_receiver = get_int(props.get_6bo4tg_k$('maxLines'));
  var tmp_11;
  if (tmp6_safe_receiver == null) {
    tmp_11 = null;
  } else {
    var x = Math.max(tmp6_safe_receiver, 1) * moreLines - 0.01;
    var tmp$ret$22 = Math.ceil(x);
    tmp_11 = numberToInt(tmp$ret$22);
  }
  var tmp7_elvis_lhs = tmp_11;
  var tmp_12 = tmp7_elvis_lhs == null ? 2147483647 : tmp7_elvis_lhs;
  var tmp8_safe_receiver = get_int(props.get_6bo4tg_k$('minLines'));
  var tmp9_elvis_lhs = tmp8_safe_receiver == null ? null : coerceIn_0(tmp8_safe_receiver, 1, 100);
  var tmp_13 = tmp9_elvis_lhs == null ? 1 : tmp9_elvis_lhs;
  var tmp0 = get_entries_2();
  var tmp$ret$23;
  $l$block: {
    var _iterator__ex2g4s_0 = tmp0.iterator_jk1svi_k$();
    while (_iterator__ex2g4s_0.hasNext_bitz1p_k$()) {
      var element_0 = _iterator__ex2g4s_0.next_20eer_k$();
      if (element_0.name_1 === get_string(props.get_6bo4tg_k$('overflow'))) {
        tmp$ret$23 = element_0;
        break $l$block;
      }
    }
    tmp$ret$23 = null;
  }
  var tmp10_elvis_lhs = tmp$ret$23;
  var tmp_14 = tmp10_elvis_lhs == null ? Overflow_Clip_getInstance() : tmp10_elvis_lhs;
  var tmp_15 = !(get_bool(props.get_6bo4tg_k$('softWrap')) === false);
  var b = inside.points_1(least) * 0.85;
  var a = Math.max(least, b) / inside.points_1(most);
  var tmp_16 = Math.min(a, 1.0);
  var tmp_17;
  if (label == null) {
    var tmp_18;
    if (sign == null) {
      tmp_18 = null;
    } else {
      var tmp_19;
      if (isAmount) {
        tmp_19 = sign;
      } else {
        tmp_19 = null;
      }
      tmp_18 = tmp_19;
    }
    var tmp13_safe_receiver = tmp_18;
    tmp_17 = tmp13_safe_receiver == null ? null : tmp13_safe_receiver + text;
  } else {
    tmp_17 = label;
  }
  var look_0 = tmp_7.copy$default_oc3qjl_k$(VOID, VOID, VOID, VOID, tmp_10, tmp_12, tmp_13, tmp_14, tmp_15, tmp_16, VOID, VOID, tmp_17);
  return (new TextView($this.services_1, text, look_0, VOID, path)).view_1;
}
function running($this, node, inside, label, clock) {
  var it = look($this, inside.styleOf_kywu2w_k$(node.props_1), inside);
  var look_0 = it.copy$default_oc3qjl_k$(it.font_1.copy$default_z9rxmo_k$(VOID, VOID, VOID, false, false, true, 0.0), VOID, VOID, VOID, VOID, 1, VOID, VOID, false, 0.6, VOID, VOID, VOID, label);
  return (new TextView($this.services_1, clock.samples_1.get_c1px32_k$(0), look_0, clock)).view_1;
}
function clock($this, node, inside, label) {
  var _destruct__k2r9zo = to($this.request_1.nowEpochMillis_1, $this.request_1.settings_1.uses24Hours_1 ? 'H:mm' : 'h:mm a');
  var now = _destruct__k2r9zo.component1_7eebsc_k$();
  var usual = _destruct__k2r9zo.component2_7eebsb_k$();
  var tmp0_safe_receiver = node.string_m28nxz_k$($this.request_1.settings_1.uses24Hours_1 ? 'format24Hour' : 'format12Hour');
  var tmp;
  if (tmp0_safe_receiver == null) {
    tmp = null;
  } else {
    var tmp_0;
    var tmp_1;
    var containsArg = tmp0_safe_receiver.length;
    if (1 <= containsArg ? containsArg <= 30 : false) {
      var tmp2_all_receiver = 'hHmsaEdMy:.,/- ';
      var tmp$ret$2;
      $l$block: {
        var inductionVariable = 0;
        while (inductionVariable < charSequenceLength(tmp0_safe_receiver)) {
          var element = charSequenceGet(tmp0_safe_receiver, inductionVariable);
          inductionVariable = inductionVariable + 1 | 0;
          if (!contains_3(tmp2_all_receiver, element)) {
            tmp$ret$2 = false;
            break $l$block;
          }
        }
        tmp$ret$2 = true;
      }
      tmp_1 = tmp$ret$2;
    } else {
      tmp_1 = false;
    }
    if (tmp_1) {
      tmp_0 = tmp0_safe_receiver;
    } else {
      tmp_0 = null;
    }
    tmp = tmp_0;
  }
  var tmp1_elvis_lhs = tmp;
  var pattern = tmp1_elvis_lhs == null ? usual : tmp1_elvis_lhs;
  var tmp2_safe_receiver = node.string_m28nxz_k$('timeZone');
  var zone = tmp2_safe_receiver == null ? null : take_0(tmp2_safe_receiver, 60);
  var size = $this.services_1.budget_1.spend_w6o5i_k$(2000) ? 8 : 1;
  var list = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(size);
  var inductionVariable_0 = 0;
  if (inductionVariable_0 < size)
    do {
      var index = inductionVariable_0;
      inductionVariable_0 = inductionVariable_0 + 1 | 0;
      var tmp$ret$8 = $this.services_1.words_1.clock_tnw9s1_k$(pattern, zone, add(now, multiply(numberToLong(imul_0(3, index)), new Long(3600000, 0))));
      list.add_utx5q5_k$(tmp$ret$8);
    }
     while (inductionVariable_0 < size);
  var samples = list;
  var tmp_2 = !$this.request_1.isStill_1;
  var this_0 = add(now, new Long(3600000, 0));
  var tmp_3;
  var tmp$ret$11;
  $l$block_0: {
    var inductionVariable_1 = 0;
    while (inductionVariable_1 < charSequenceLength(pattern)) {
      var element_0 = charSequenceGet(pattern, inductionVariable_1);
      inductionVariable_1 = inductionVariable_1 + 1 | 0;
      if (contains_3('EdM', element_0)) {
        tmp$ret$11 = true;
        break $l$block_0;
      }
    }
    tmp$ret$11 = false;
  }
  if (tmp$ret$11) {
    tmp_3 = this_0;
  } else {
    tmp_3 = null;
  }
  var tmp_4 = tmp_3;
  var this_1 = divide(now, new Long(60000, 0));
  var tmp$ret$13 = add(this_1, fromInt(1));
  return running($this, node, inside, label, new Clock(samples, tmp_2, tmp_4, multiply(tmp$ret$13, new Long(60000, 0)), VOID, VOID, pattern, zone));
}
function timer($this, node, inside, label) {
  var _destruct__k2r9zo = to($this.request_1.nowEpochMillis_1, node.isOn_xo5n7z_k$('countDown'));
  var now = _destruct__k2r9zo.component1_7eebsc_k$();
  var countsDown = _destruct__k2r9zo.component2_7eebsb_k$();
  var tmp0_elvis_lhs = get_epochMillis(node.props_1.get_6bo4tg_k$('base'));
  var base = tmp0_elvis_lhs == null ? now : tmp0_elvis_lhs;
  var tmp;
  if (compare(base, now) > 0 === countsDown) {
    var this_0 = node.props_1;
    tmp = (isInterface(this_0, KtMap) ? this_0 : THROW_CCE()).containsKey_aw81wo_k$('base');
  } else {
    tmp = false;
  }
  var isRunning = tmp;
  var shown = isRunning ? abs_0(subtract(now, base)) : new Long(0, 0);
  var tmp_0;
  if (countsDown) {
    tmp_0 = base;
  } else {
    var tmp_1 = new Long(3600000, 0);
    var tmp0 = generateSequence(tmp_1, ViewBuilder$timer$lambda);
    var tmp$ret$2;
    $l$block: {
      var _iterator__ex2g4s = tmp0.iterator_jk1svi_k$();
      while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
        var element = _iterator__ex2g4s.next_20eer_k$();
        if (compare(element, shown) > 0) {
          tmp$ret$2 = element;
          break $l$block;
        }
      }
      throw NoSuchElementException.new_kotlin_NoSuchElementException_eborbh_k$('Sequence contains no element matching the predicate.');
    }
    tmp_0 = add(base, tmp$ret$2);
  }
  var end = tmp_0;
  var tmp_2 = listOf(digits($this, shown));
  var tmp_3 = isRunning && !$this.request_1.isStill_1;
  var tmp_4;
  if (isRunning) {
    var a = add(now, new Long(60000, 0));
    tmp_4 = compare(a, end) <= 0 ? a : end;
  } else {
    var tmp_5;
    if (compare(base, now) > 0) {
      tmp_5 = base;
    } else {
      tmp_5 = null;
    }
    tmp_4 = tmp_5;
  }
  return running($this, node, inside, label, new Clock(tmp_2, tmp_3, end, tmp_4, base, countsDown));
}
function digits($this, millis) {
  var seconds = divide(millis, fromInt(1000));
  var tmp;
  if (compare(seconds, new Long(3600, 0)) >= 0) {
    tmp = divide(seconds, fromInt(3600)).toString() + ':';
  } else {
    tmp = '';
  }
  var tmp_0 = tmp;
  var this_0 = divide(seconds, fromInt(60));
  var tmp$ret$3 = modulo(this_0, fromInt(60));
  var tmp_1 = digits$twoDigits(tmp$ret$3);
  var tmp$ret$4 = modulo(seconds, fromInt(60));
  return tmp_0 + (tmp_1 + ':' + digits$twoDigits(tmp$ret$4));
}
function image($this, node, inside, label) {
  var url = node.string_m28nxz_k$('url');
  var tmp;
  if (url == null) {
    tmp = null;
  } else {
    var tmp_0;
    var tmp_1;
    if (node.isHidden_1) {
      tmp_1 = true;
    } else {
      var tmp0_safe_receiver = $this.request_1.root_1;
      tmp_1 = (tmp0_safe_receiver == null ? null : tmp0_safe_receiver.get_paints_hxz7by_k$()) === true;
    }
    if (!tmp_1) {
      tmp_0 = url;
    } else {
      tmp_0 = null;
    }
    tmp = tmp_0;
  }
  var tmp1_safe_receiver = tmp;
  var tmp_2;
  if (tmp1_safe_receiver == null) {
    tmp_2 = null;
  } else {
    tmp_2 = $this.services_1.imageRatio_1(tmp1_safe_receiver);
  }
  var ratio = tmp_2;
  var tmp2_elvis_lhs = Companion_getInstance_27().of_ml0nxs_k$(node.props_1.get_6bo4tg_k$('alignment'));
  var _destruct__k2r9zo = tmp2_elvis_lhs == null ? Companion_getInstance_27().Center_1 : tmp2_elvis_lhs;
  var x = _destruct__k2r9zo.component1_7eebsc_k$();
  var y = _destruct__k2r9zo.component2_7eebsb_k$();
  return new View($this.services_1.budget_1, ViewBuilder$image$lambda(ratio, node, x, inside, y, label, $this, url));
}
function ViewBuilder$part$lambda(it) {
  return new Measured(0.0, 0.0, VOID, VOID, ViewBuilder$part$lambda$lambda);
}
function ViewBuilder$part$lambda$lambda(pass, _unused_var__etf5q3, _unused_var__etf5q3_0) {
  var tmp0 = pass.cuts_1;
  var element = new LayoutCut('too many modifiers lie inside each other');
  tmp0.add_utx5q5_k$(element);
  return Unit_instance;
}
function part$children(inside, $node, $path, this$0, $layers, $steps, within) {
  within = within === VOID ? inside : within;
  var this_0 = $node.children_1;
  var tmp;
  if ($path.get_size_woubt6_k$() < 24) {
    tmp = this_0;
  } else {
    tmp = null;
  }
  var tmp0_elvis_lhs = tmp;
  var this_1 = tmp0_elvis_lhs == null ? emptyList() : tmp0_elvis_lhs;
  var destination = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(this_1, 10));
  var index = 0;
  var _iterator__ex2g4s = this_1.iterator_jk1svi_k$();
  while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
    var item = _iterator__ex2g4s.next_20eer_k$();
    var _unary__edvuaz = index;
    index = _unary__edvuaz + 1 | 0;
    var index_0 = checkIndexOverflow(_unary__edvuaz);
    var tmp_0 = plus($path, index_0);
    var tmp0_safe_receiver = getOrNull_1($node.children_1, index_0 - 1 | 0);
    var tmp$ret$5 = this$0.part$default_zho3b_k$(item, tmp_0, within, VOID, tmp0_safe_receiver == null ? null : _get_sign__ddo3e6(this$0, tmp0_safe_receiver), $layers + $steps.get_size_woubt6_k$() | 0);
    destination.add_utx5q5_k$(tmp$ret$5);
  }
  return destination;
}
function ViewBuilder$part$lambda_0($path) {
  return (pass, box, draw) => {
    pass.showsSide_fa053j_k$($path, box);
    draw();
    return Unit_instance;
  };
}
function ViewBuilder$timer$lambda(it) {
  return multiply(it, fromInt(10));
}
function digits$twoDigits(number) {
  return padStart(number.toString(), 2, _Char___init__impl__6a9atx(48));
}
function ViewBuilder$image$lambda$lambda$lambda($pass, $url, $ratio, $drawn, $inside, this$0) {
  return () => {
    var this_0 = $url;
    var tmp;
    if (!($ratio == null)) {
      tmp = this_0;
    } else {
      tmp = null;
    }
    var tmp$ret$0 = tmp;
    $pass.image_a1fcmz_k$(tmp$ret$0, $drawn, $inside.role_wr68n8_k$('surfaceVariant'), this$0.services_1.loadsPictures_1);
    return Unit_instance;
  };
}
function ViewBuilder$image$lambda$lambda($width, $height, $node, $ratio, $x, $inside, $y, $label, this$0, $url) {
  return (pass, left, top) => {
    var it = boxAt(left, top, $width, $height);
    var box = $node.string_m28nxz_k$('contentScale') === 'Crop' ? pass.toEdge_ntpsfs_k$(it) : it;
    var this_0 = $node.string_m28nxz_k$('contentScale');
    var tmp;
    if (!($ratio == null)) {
      tmp = this_0;
    } else {
      tmp = null;
    }
    var tmp0_elvis_lhs = tmp;
    var tmp_0;
    if ((tmp0_elvis_lhs == null ? 'FillBounds' : tmp0_elvis_lhs) === 'FillBounds') {
      tmp_0 = box;
    } else {
      var tmp_1;
      if ($node.string_m28nxz_k$('contentScale') === 'Crop') {
        var tmp0 = $width;
        var tmp_2 = get_height(box);
        var tmp2_elvis_lhs = $ratio;
        var b = tmp_2 * (tmp2_elvis_lhs == null ? 1.0 : tmp2_elvis_lhs);
        tmp_1 = Math.max(tmp0, b);
      } else {
        var tmp0_0 = $width;
        var tmp3_elvis_lhs = $ratio;
        var b_0 = $height * (tmp3_elvis_lhs == null ? 1.0 : tmp3_elvis_lhs);
        tmp_1 = Math.min(tmp0_0, b_0);
      }
      var it_0 = tmp_1;
      var tmp_3 = $width - it_0;
      var tmp0_elvis_lhs_0 = $x;
      var tmp_4 = left + tmp_3 * fromLeft(tmp0_elvis_lhs_0 == null ? 0.5 : tmp0_elvis_lhs_0, $inside.isRightToLeft_1);
      var tmp_5 = get_height(box);
      var tmp1_elvis_lhs = $ratio;
      var tmp_6 = tmp_5 - it_0 / (tmp1_elvis_lhs == null ? 1.0 : tmp1_elvis_lhs);
      var tmp2_elvis_lhs_0 = $y;
      var tmp_7 = top + tmp_6 * (tmp2_elvis_lhs_0 == null ? 0.5 : tmp2_elvis_lhs_0);
      var tmp3_elvis_lhs_0 = $ratio;
      tmp_0 = boxAt(tmp_4, tmp_7, it_0, it_0 / (tmp3_elvis_lhs_0 == null ? 1.0 : tmp3_elvis_lhs_0));
    }
    var drawn = tmp_0;
    var tmp_8 = new Rounded(box);
    pass.clipped_ycr04n_k$(tmp_8, ViewBuilder$image$lambda$lambda$lambda(pass, $url, $ratio, drawn, $inside, this$0));
    var tmp_9;
    if ($node.isHidden_1) {
      var tmp_10 = get_centerX(box);
      var tmp_11 = get_centerY(box);
      var tmp0_1 = get_width(box);
      var b_1 = get_height(box);
      var a = Math.min(tmp0_1, b_1) / 4;
      var tmp$ret$9 = Math.min(a, 14.0);
      var it_1 = boxAround(tmp_10, tmp_11, tmp$ret$9);
      pass.sign_hqia7m_k$(new Icon('eyeSlash', it_1, pass.ink$default_e0xa8i_k$(get_paint($inside.role_wr68n8_k$('onSurfaceVariant')), it_1, it_1), false));
      tmp_9 = Unit_instance;
    }
    var this_1 = this$0.services_1.words_1.get_hiddenImage_eeqvs_k$();
    var tmp_12;
    if ($node.isHidden_1) {
      tmp_12 = this_1;
    } else {
      tmp_12 = null;
    }
    var tmp$ret$12 = tmp_12;
    var _iterator__ex2g4s = listOfNotNull([$label, tmp$ret$12]).iterator_jk1svi_k$();
    while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
      var words = _iterator__ex2g4s.next_20eer_k$();
      pass.say$default_spnk3r_k$(box, words, false);
    }
    return Unit_instance;
  };
}
function ViewBuilder$image$lambda($ratio, $node, $x, $inside, $y, $label, this$0, $url) {
  return (room) => {
    var tmp;
    if (isFinite(room.maxWidth_1)) {
      tmp = room.maxWidth_1;
    } else if (isFinite(room.maxHeight_1)) {
      var tmp0_elvis_lhs = $ratio;
      tmp = room.maxHeight_1 * (tmp0_elvis_lhs == null ? 1.0 : tmp0_elvis_lhs);
    } else {
      tmp = 100.0;
    }
    var wide = tmp;
    var tmp1_elvis_lhs = $ratio;
    var height = room.height_21djpr_k$(wide / (tmp1_elvis_lhs == null ? 1.0 : tmp1_elvis_lhs));
    var tmp_0;
    if (contains_1(setOf_0(['Crop', 'FillBounds']), $node.string_m28nxz_k$('contentScale'))) {
      tmp_0 = wide;
    } else {
      var tmp2_elvis_lhs = $ratio;
      var b = height * (tmp2_elvis_lhs == null ? 1.0 : tmp2_elvis_lhs);
      tmp_0 = Math.min(wide, b);
    }
    var width = room.width_h0xe6_k$(tmp_0);
    return new Measured(width, height, VOID, VOID, ViewBuilder$image$lambda$lambda(width, height, $node, $ratio, $x, $inside, $y, $label, this$0, $url));
  };
}
var textSteps;
function get_scaleSteps() {
  _init_properties_WidgetLayout_kt__597q5q();
  return scaleSteps;
}
var scaleSteps;
function scaled(_this__u8e3s4, by, draw) {
  _init_properties_WidgetLayout_kt__597q5q();
  var tmp;
  if (!(by === 1.0)) {
    _this__u8e3s4.transformed_21mzru_k$(Companion_instance_18.scaled$default_7msbkm_k$(by), draw);
    tmp = Unit_instance;
  } else {
    tmp = draw();
  }
  return tmp;
}
function aboveNotice(_this__u8e3s4, rows) {
  _init_properties_WidgetLayout_kt__597q5q();
  var tmp0 = rows.bottom_1;
  var tmp0_elvis_lhs = _this__u8e3s4.get_noticeTop_v454jw_k$();
  var b = tmp0_elvis_lhs == null ? rows.bottom_1 : tmp0_elvis_lhs;
  var tmp$ret$0 = Math.min(tmp0, b);
  return rows.copy$default_6ytg3d_k$(VOID, VOID, VOID, tmp$ret$0);
}
function draw_1($this, scheme, fills) {
  $this.services_1.budget_1.refill_54mr1i_k$();
  var under = $this.inside_1.role_wr68n8_k$('widgetBackground').resolved_vh8dcc_k$(scheme).copy$default_dejjbp_k$(VOID, VOID, VOID, 1.0);
  var tmp = new Backdrop(listOf(under));
  var this_0 = new MeasureBudget();
  var tmp_0;
  if ($this.request_1.settings_1.fontScale_1 > 1 && scheme.equals(Scheme_Light_getInstance())) {
    tmp_0 = this_0;
  } else {
    tmp_0 = null;
  }
  var tmp$ret$0 = tmp_0;
  var pass = new DrawPass(scheme, $this.canvas_1, $this.request_1.cornerRadius_1, $this.services_1.budget_1, tmp, fills, $this.room_1, $this.zoom_1, tmp$ret$0, $this.request_1.settings_1.isContrastRaised_1);
  var tmp_1;
  if ($this.fitted_1 == null) {
    tmp_1 = $this.textGrowth_1;
  } else {
    var tmp0 = $this.textGrowth_1 * $this.zoom_1;
    var a = $this.request_1.settings_1.fontScale_1;
    var tmp2 = Math.max(a, 1.0);
    var c = 1.15 * $this.zoom_1;
    tmp_1 = Math.min(tmp0, tmp2, c);
  }
  var noticeGrowth = tmp_1;
  var tmp_2 = $this.request_1.settings_1.fontScale_1 > 1;
  var tmp0_0 = $this.request_1.tapped_1;
  var key = emptyList();
  var tmp$ret$4 = (isInterface(tmp0_0, KtMap) ? tmp0_0 : THROW_CCE()).containsKey_aw81wo_k$(key);
  var notices = new NoticeViews($this.services_1, noticeGrowth, tmp_2, $this.request_1.settings_1.isRightToLeft_1, tmp$ret$4);
  var tmp0_elvis_lhs = $this.fitted_1;
  var tmp_3;
  if (tmp0_elvis_lhs == null) {
    notices.drawInPlaceOfWidget_h1p2kd_k$($this.request_1.notice_1, pass, !($this.request_1.canvas_1.part_1 == null));
    return pass;
  } else {
    tmp_3 = tmp0_elvis_lhs;
  }
  var _destruct__k2r9zo = tmp_3;
  var step = _destruct__k2r9zo.component1_7eebsc_k$();
  var content = _destruct__k2r9zo.component2_7eebsb_k$();
  var tmp_4 = pass;
  var tmp1_safe_receiver = $this.request_1.notice_1;
  var tmp_5;
  if (tmp1_safe_receiver == null) {
    tmp_5 = null;
  } else {
    var tmp_6;
    if (!(tmp1_safe_receiver.offer_1 == null)) {
      tmp_6 = tmp1_safe_receiver;
    } else {
      tmp_6 = null;
    }
    tmp_5 = tmp_6;
  }
  var tmp2_safe_receiver = tmp_5;
  var tmp_7;
  if (tmp2_safe_receiver == null) {
    tmp_7 = null;
  } else {
    tmp_7 = notices.placeOf_r0jzz5_k$(tmp2_safe_receiver, $this.canvas_1);
  }
  tmp_4.offer_1 = tmp_7;
  var tmp3_safe_receiver = $this.ground_1;
  var paint = $this.inside_1.paint_c7kytl_k$(tmp3_safe_receiver == null ? null : getOrNull_1(tmp3_safe_receiver, 1));
  var tmp5_safe_receiver = paint == null ? null : paint.get_colors_c05661_k$();
  var tmp_8;
  if (tmp5_safe_receiver == null) {
    tmp_8 = null;
  } else {
    var tmp$ret$12;
    $l$block_0: {
      var tmp_9;
      if (isInterface(tmp5_safe_receiver, Collection)) {
        tmp_9 = tmp5_safe_receiver.isEmpty_y1axqb_k$();
      } else {
        tmp_9 = false;
      }
      if (tmp_9) {
        tmp$ret$12 = true;
        break $l$block_0;
      }
      var _iterator__ex2g4s = tmp5_safe_receiver.iterator_jk1svi_k$();
      while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
        var element = _iterator__ex2g4s.next_20eer_k$();
        if (!(element.resolved_vh8dcc_k$(scheme).alpha_1 >= 1)) {
          tmp$ret$12 = false;
          break $l$block_0;
        }
      }
      tmp$ret$12 = true;
    }
    tmp_8 = tmp$ret$12;
  }
  if (!(tmp_8 === true)) {
    pass.shape$default_g5u755_k$(new Rounded($this.canvas_1), new Solid(under.get_argb_woj09h_k$()));
  }
  var told = new Box(0.0, 0.0, get_width($this.canvas_1) / $this.scale_1, get_height($this.canvas_1) / $this.scale_1);
  if (paint == null)
    null;
  else {
    scaled(pass, $this.scale_1, Picture$draw$lambda(pass, told, $this, paint));
  }
  if (step < $this.scale_1) {
    var tmp0_1 = pass.notes_1;
    var this_1 = step * 100;
    var element_0 = 'the content overflows and is drawn at ' + roundToInt(this_1) + '%';
    tmp0_1.add_utx5q5_k$(element_0);
  }
  pass.goingOnBelow_2h9pb4_k$(Picture$draw$lambda_0(pass, step, content));
  if ($this.tookTooLong_1 || $this.services_1.budget_1.get_isSpent_ziid8l_k$()) {
    var tmp7_safe_receiver = pass.list_1;
    var tmp0_elvis_lhs_0 = tmp7_safe_receiver == null ? null : tmp7_safe_receiver.rows_1;
    var this_2 = tmp0_elvis_lhs_0 == null ? emptyList() : tmp0_elvis_lhs_0;
    var destination = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(this_2, 10));
    var _iterator__ex2g4s_0 = this_2.iterator_jk1svi_k$();
    while (_iterator__ex2g4s_0.hasNext_bitz1p_k$()) {
      var item = _iterator__ex2g4s_0.next_20eer_k$();
      var tmp$ret$21 = item.pass_1;
      destination.add_utx5q5_k$(tmp$ret$21);
    }
    var _iterator__ex2g4s_1 = plus(destination, pass).iterator_jk1svi_k$();
    while (_iterator__ex2g4s_1.hasNext_bitz1p_k$()) {
      var element_1 = _iterator__ex2g4s_1.next_20eer_k$();
      element_1.taps_1.clear_j9egeb_k$();
    }
    var tmp0_2 = pass.notes_1;
    var element_2 = 'the layout took too long and was stopped';
    tmp0_2.add_utx5q5_k$(element_2);
    var tmp0_3 = pass.cuts_1;
    var element_3 = new LayoutCut('the layout took too long, so parts are left out. Use fewer parts, and nest fewer of them');
    tmp0_3.add_utx5q5_k$(element_3);
  }
  $this.services_1.budget_1.refill_54mr1i_k$();
  var this_3 = pass.list_1;
  pass.list_1 = null;
  var list = this_3;
  var tmp8_safe_receiver = $this.request_1.notice_1;
  if (tmp8_safe_receiver == null)
    null;
  else {
    notices.drawOverPicture_pwdj6u_k$(tmp8_safe_receiver, pass);
  }
  var tmp_10 = pass;
  var tmp_11;
  if (list == null) {
    tmp_11 = null;
  } else {
    var box = aboveNotice(pass, list.box_1);
    var tmp_12;
    var tmp_13 = get_height(box);
    var tmp0_4 = get_height(list.box_1);
    var tmp0_safe_receiver = firstOrNull(list.rows_1);
    var tmp1_safe_receiver_0 = tmp0_safe_receiver == null ? null : tmp0_safe_receiver.pass_1;
    var tmp2_safe_receiver_0 = tmp1_safe_receiver_0 == null ? null : tmp1_safe_receiver_0.bounds_1;
    var tmp3_elvis_lhs = tmp2_safe_receiver_0 == null ? null : get_height(tmp2_safe_receiver_0);
    var b = tmp3_elvis_lhs == null ? 0.0 : tmp3_elvis_lhs;
    if (tmp_13 < Math.min(tmp0_4, b)) {
      tmp_12 = true;
    } else {
      var tmp0_5 = pass.taps_1;
      var tmp$ret$33;
      $l$block_2: {
        var tmp_14;
        if (isInterface(tmp0_5, Collection)) {
          tmp_14 = tmp0_5.isEmpty_y1axqb_k$();
        } else {
          tmp_14 = false;
        }
        if (tmp_14) {
          tmp$ret$33 = false;
          break $l$block_2;
        }
        var _iterator__ex2g4s_2 = tmp0_5.iterator_jk1svi_k$();
        while (_iterator__ex2g4s_2.hasNext_bitz1p_k$()) {
          var element_4 = _iterator__ex2g4s_2.next_20eer_k$();
          if (!equals(element_4.target_1, Notice_instance) && liesUnder(element_4.box_1, box)) {
            tmp$ret$33 = true;
            break $l$block_2;
          }
        }
        tmp$ret$33 = false;
      }
      tmp_12 = tmp$ret$33;
    }
    if (tmp_12) {
      list.isHidden_1 = true;
    }
    if (list.isHidden_1) {
      var tmp0_6 = pass.cuts_1;
      var element_5 = new LayoutCut("the list can't scroll. Use one list, whole inside the widget, not in a control, alpha, rotate, scale, blur or an uneven clip, with nothing under or over it");
      tmp0_6.add_utx5q5_k$(element_5);
    }
    tmp_11 = list;
  }
  tmp_10.list_1 = tmp_11;
  return pass;
}
function Picture$above$lambda($services, this$0) {
  return (it) => $services.grown_1(it, this$0.textGrowth_1);
}
function Picture$draw$lambda($pass, $told, this$0, $it) {
  return () => {
    $pass.shape$default_g5u755_k$(new Rounded(grown($told, !(this$0.scale_1 === 1.0) ? 1.0 : 0.0)), $pass.fill$default_c2reza_k$($it, $told));
    return Unit_instance;
  };
}
function Picture$draw$lambda$lambda($content, $pass) {
  return () => {
    $content.draw_1($pass, 0.0, 0.0);
    return Unit_instance;
  };
}
function Picture$draw$lambda_0($pass, $step, $content) {
  return () => {
    scaled($pass, $step, Picture$draw$lambda$lambda($content, $pass));
    return Unit_instance;
  };
}
var properties_initialized_WidgetLayout_kt_c979qo;
function _init_properties_WidgetLayout_kt__597q5q() {
  if (!properties_initialized_WidgetLayout_kt_c979qo) {
    properties_initialized_WidgetLayout_kt_c979qo = true;
    textSteps = listOf_0([2.0, 1.8, 1.5, 1.3, 1.15]);
    scaleSteps = listOf_0([1.0, 0.92, 0.84, 0.76, 0.68]);
  }
}
function fractionOf(_this__u8e3s4, value) {
  return _this__u8e3s4.get_endInclusive_r07xpi_k$() > _this__u8e3s4.get_start_iypx6h_k$() ? (value - _this__u8e3s4.get_start_iypx6h_k$()) / (_this__u8e3s4.get_endInclusive_r07xpi_k$() - _this__u8e3s4.get_start_iypx6h_k$()) : 0.5;
}
var Area_instance;
function Area_getInstance() {
  return Area_instance;
}
var Points_instance;
function Points_getInstance() {
  return Points_instance;
}
var LonePoint_instance;
function LonePoint_getInstance() {
  return LonePoint_instance;
}
function _get_value__a43j40_0($this, $receiver) {
  var tmp0_safe_receiver = get_finite($receiver);
  var tmp;
  if (tmp0_safe_receiver == null) {
    tmp = null;
  } else {
    var tmp_0;
    if (Math.abs(tmp0_safe_receiver) < 1.0E300) {
      tmp_0 = tmp0_safe_receiver;
    } else {
      tmp_0 = null;
    }
    tmp = tmp_0;
  }
  return tmp;
}
function points($this, data, role) {
  var tmp0_elvis_lhs = get_array(data);
  var tmp$ret$0 = tmp0_elvis_lhs == null ? emptyList() : tmp0_elvis_lhs;
  var tmp0 = take(tmp$ret$0, 200);
  var destination = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
  var index = 0;
  var _iterator__ex2g4s = tmp0.iterator_jk1svi_k$();
  while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
    var item = _iterator__ex2g4s.next_20eer_k$();
    var _unary__edvuaz = index;
    index = _unary__edvuaz + 1 | 0;
    var tmp0_0 = checkIndexOverflow(_unary__edvuaz);
    var tmp$ret$5;
    $l$block: {
      var tmp0_elvis_lhs_0 = get_fields(item);
      var fields = tmp0_elvis_lhs_0 == null ? mapOf_0([to('x', JsonPrimitive_2(tmp0_0)), to('y', item)]) : tmp0_elvis_lhs_0;
      var tmp1_elvis_lhs = _get_value__a43j40_0(Companion_instance_23, fields.get_wei43m_k$('y'));
      var tmp;
      if (tmp1_elvis_lhs == null) {
        tmp$ret$5 = null;
        break $l$block;
      } else {
        tmp = tmp1_elvis_lhs;
      }
      var y = tmp;
      var tmp2_safe_receiver = get_number(fields.get_wei43m_k$('x'));
      var tmp_0;
      if (tmp2_safe_receiver == null) {
        tmp_0 = null;
      } else {
        var tmp_1;
        if (Math.abs(tmp2_safe_receiver) < 1.0E300) {
          tmp_1 = tmp2_safe_receiver;
        } else {
          tmp_1 = null;
        }
        tmp_0 = tmp_1;
      }
      var x = tmp_0;
      var tmp3_safe_receiver = get_string(fields.get_wei43m_k$('x'));
      var tmp4_elvis_lhs = tmp3_safe_receiver == null ? null : take_0(tmp3_safe_receiver, 200);
      var tmp_2 = tmp4_elvis_lhs == null ? tmp0_0.toString() : tmp4_elvis_lhs;
      var tmp5_safe_receiver = get_string(fields.get_wei43m_k$('series'));
      tmp$ret$5 = new Point_0(tmp_2, x, y, y, tmp5_safe_receiver == null ? null : take_0(tmp5_safe_receiver, 200), Companion_instance_26.of_s3dezg_k$(fields.get_wei43m_k$('color'), role));
    }
    var tmp0_safe_receiver = tmp$ret$5;
    if (tmp0_safe_receiver == null)
      null;
    else {
      destination.add_utx5q5_k$(tmp0_safe_receiver);
    }
  }
  var all = destination;
  var tmp_3;
  var tmp$ret$11;
  $l$block_1: {
    var tmp_4;
    if (isInterface(all, Collection)) {
      tmp_4 = all.isEmpty_y1axqb_k$();
    } else {
      tmp_4 = false;
    }
    if (tmp_4) {
      tmp$ret$11 = false;
      break $l$block_1;
    }
    var _iterator__ex2g4s_0 = all.iterator_jk1svi_k$();
    while (_iterator__ex2g4s_0.hasNext_bitz1p_k$()) {
      var element = _iterator__ex2g4s_0.next_20eer_k$();
      if (element.x_1 == null) {
        tmp$ret$11 = true;
        break $l$block_1;
      }
    }
    tmp$ret$11 = false;
  }
  if (tmp$ret$11) {
    var destination_0 = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(all, 10));
    var _iterator__ex2g4s_1 = all.iterator_jk1svi_k$();
    while (_iterator__ex2g4s_1.hasNext_bitz1p_k$()) {
      var item_0 = _iterator__ex2g4s_1.next_20eer_k$();
      var tmp$ret$15 = item_0.copy$default_merlq4_k$(VOID, null);
      destination_0.add_utx5q5_k$(tmp$ret$15);
    }
    tmp_3 = destination_0;
  } else {
    tmp_3 = all;
  }
  return tmp_3;
}
function index($this, at, all) {
  var tmp;
  var tmp0_safe_receiver = at instanceof JsonPrimitive ? at : null;
  if ((tmp0_safe_receiver == null ? null : tmp0_safe_receiver.get_isString_zep7bw_k$()) === true) {
    var tmp$ret$0;
    $l$block: {
      var index = 0;
      var _iterator__ex2g4s = all.iterator_jk1svi_k$();
      while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
        var item = _iterator__ex2g4s.next_20eer_k$();
        if (item.label_1 === at.get_content_h02jrk_k$()) {
          tmp$ret$0 = index;
          break $l$block;
        }
        index = index + 1 | 0;
      }
      tmp$ret$0 = -1;
    }
    tmp = tmp$ret$0;
  } else {
    var tmp1_safe_receiver = get_int(at);
    var tmp_0;
    if (tmp1_safe_receiver == null) {
      tmp_0 = null;
    } else {
      tmp_0 = tmp1_safe_receiver < 0 ? all.get_size_woubt6_k$() + tmp1_safe_receiver | 0 : tmp1_safe_receiver;
    }
    tmp = tmp_0;
  }
  var index_0 = tmp;
  var tmp_1;
  if (index_0 == null) {
    tmp_1 = null;
  } else {
    var tmp_2;
    if (0 <= index_0 ? index_0 <= (all.get_size_woubt6_k$() - 1 | 0) : false) {
      tmp_2 = index_0;
    } else {
      tmp_2 = null;
    }
    tmp_1 = tmp_2;
  }
  return tmp_1;
}
function marks($this, kind, props, isSingle, hasSeries) {
  var tmp;
  if (kind === 'bar') {
    var tmp0_safe_receiver = length_0(props, 'barWidth');
    var tmp_0 = tmp0_safe_receiver == null ? null : coerceIn(tmp0_safe_receiver, 0.05, 1.0);
    var tmp_1;
    if (get_string(props.get_wei43m_k$('barRadius')) === 'capsule' && !hasSeries) {
      tmp_1 = null;
    } else {
      var tmp1_safe_receiver = length_0(props, 'barRadius');
      var tmp2_elvis_lhs = tmp1_safe_receiver == null ? null : coerceIn(tmp1_safe_receiver, 0.0, 100.0);
      tmp_1 = tmp2_elvis_lhs == null ? 3.0 : tmp2_elvis_lhs;
    }
    tmp = new Bars(tmp_0, tmp_1);
  } else if (isSingle) {
    tmp = LonePoint_instance;
  } else if (kind === 'point') {
    tmp = Points_instance;
  } else if (kind === 'area') {
    tmp = Area_instance;
  } else {
    var tmp3_safe_receiver = isOn(props, 'fill') ? emptyMap() : get_fields(props.get_wei43m_k$('fill'));
    var tmp_2;
    if (tmp3_safe_receiver == null) {
      tmp_2 = null;
    } else {
      var tmp_3;
      if (!hasSeries) {
        tmp_3 = tmp3_safe_receiver;
      } else {
        tmp_3 = null;
      }
      tmp_2 = tmp_3;
    }
    var fill = tmp_2;
    var tmp4_safe_receiver = length_0(props, 'lineWidth');
    var tmp5_elvis_lhs = tmp4_safe_receiver == null ? null : coerceIn(tmp4_safe_receiver, 0.5, 20.0);
    var tmp_4 = tmp5_elvis_lhs == null ? 2.5 : tmp5_elvis_lhs;
    var tmp_5;
    if (fill == null) {
      tmp_5 = null;
    } else {
      var tmp0_elvis_lhs = get_unitInterval(fill.get_wei43m_k$('from'));
      tmp_5 = tmp0_elvis_lhs == null ? 0.35 : tmp0_elvis_lhs;
    }
    var tmp_6 = tmp_5;
    var tmp8_elvis_lhs = get_unitInterval(fill == null ? null : fill.get_wei43m_k$('to'));
    tmp = new Line_0(tmp_4, tmp_6, tmp8_elvis_lhs == null ? 0.0 : tmp8_elvis_lhs);
  }
  return tmp;
}
function scale($this, isBar, values, requested, goal) {
  if (!(requested == null) && requested.get_size_woubt6_k$() === 2 && requested.get_c1px32_k$(0) < requested.get_c1px32_k$(1))
    return rangeTo(requested.get_c1px32_k$(0), requested.get_c1px32_k$(1));
  var tmp0_elvis_lhs = minOrNull_0(values);
  var tmp;
  if (tmp0_elvis_lhs == null) {
    return null;
  } else {
    tmp = tmp0_elvis_lhs;
  }
  var low = tmp;
  var high = max(values);
  var tmp_0;
  if (low === 0.0 && high === 0.0) {
    tmp_0 = rangeTo(0.0, 1.0);
  } else if (!isBar && low === high) {
    var tmp_1 = low - Math.abs(low) / 2;
    var tmp$ret$1 = Math.abs(high);
    tmp_0 = rangeTo(tmp_1, high + tmp$ret$1 / 2);
  } else if (!isBar && low > 0 && high - low < high / 2) {
    tmp_0 = rangeTo(low - (high - low) / 5, high + (high - low) / 10);
  } else {
    return null;
  }
  var range = tmp_0;
  var tmp_2;
  if (goal == null) {
    tmp_2 = range;
  } else {
    var a = range.get_start_iypx6h_k$();
    var tmp_3 = Math.min(a, goal);
    var a_0 = range.get_endInclusive_r07xpi_k$();
    var tmp$ret$3 = Math.max(a_0, goal);
    tmp_2 = rangeTo(tmp_3, tmp$ret$3);
  }
  return tmp_2;
}
function annotation($this, mark, points) {
  var tmp0_elvis_lhs = mark.get_wei43m_k$('at');
  var tmp1_safe_receiver = index($this, tmp0_elvis_lhs == null ? JsonPrimitive_2(-1) : tmp0_elvis_lhs, points);
  var tmp;
  if (tmp1_safe_receiver == null) {
    tmp = null;
  } else {
    var tmp0_elvis_lhs_0 = length_0(mark, 'dot');
    var tmp_0 = coerceIn(tmp0_elvis_lhs_0 == null ? 8.0 : tmp0_elvis_lhs_0, 2.0, 40.0);
    var tmp_1 = isOn(mark, 'rule');
    var tmp1_safe_receiver_0 = get_string(mark.get_wei43m_k$('label'));
    tmp = new Annotation(tmp1_safe_receiver, tmp_0, tmp_1, tmp1_safe_receiver_0 == null ? null : take_0(tmp1_safe_receiver_0, 200));
  }
  return tmp;
}
var Companion_instance_23;
function Companion_getInstance_23() {
  return Companion_instance_23;
}
var Blank_instance;
function Blank_getInstance() {
  return Blank_instance;
}
var Empty_instance;
function Empty_getInstance() {
  return Empty_instance;
}
var Companion_instance_24;
function Companion_getInstance_24() {
  return Companion_instance_24;
}
var static_init_called_8;
function static_init_8() {
  if (static_init_called_8)
    return Unit_instance;
  static_init_called_8 = true;
  Scheme_Light_instance = new Scheme('Light', 0);
  Scheme_Dark_instance = new Scheme('Dark', 1);
}
var Scheme_Light_instance;
var Scheme_Dark_instance;
function linear($this, part) {
  var tmp;
  if (part <= 0.04045) {
    tmp = part / 12.92;
  } else {
    var this_0 = (part + 0.055) / 1.055;
    tmp = Math.pow(this_0, 2.4);
  }
  return tmp;
}
function byte($this, part) {
  return coerceIn_0(roundToInt(part * 255), 0, 255);
}
var Companion_instance_25;
function Companion_getInstance_25() {
  if (Companion_instance_25 === VOID)
    new Companion_25();
  return Companion_instance_25;
}
function hex($this, digits) {
  var tmp;
  if (digits.length === 3) {
    var destination = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
    var inductionVariable = 0;
    while (inductionVariable < charSequenceLength(digits)) {
      var element = charSequenceGet(digits, inductionVariable);
      inductionVariable = inductionVariable + 1 | 0;
      var list = listOf_0([new Char(element), new Char(element)]);
      addAll(destination, list);
    }
    tmp = joinToString_0(destination, '');
  } else {
    tmp = digits;
  }
  var text = tmp;
  var tmp_0;
  if (text.length === 6) {
    tmp_0 = text;
  } else {
    tmp_0 = null;
  }
  var tmp0_safe_receiver = tmp_0;
  var tmp1_safe_receiver = tmp0_safe_receiver == null ? null : toUIntOrNull(tmp0_safe_receiver, 16);
  var tmp_1;
  var tmp_2 = tmp1_safe_receiver;
  if ((tmp_2 == null ? null : new UInt(tmp_2)) == null) {
    tmp_1 = null;
  } else {
    var tmp_3 = tmp1_safe_receiver;
    var this_0 = (tmp_3 == null ? null : new UInt(tmp_3)).data_1;
    var tmp$ret$7 = _UInt___get_data__impl__f0vqqw(this_0);
    tmp_1 = Rgba.new_com_anthropic_claude_madewidget_bitmaprenderer_tree_Rgba_rmvg_k$(tmp$ret$7);
  }
  return tmp_1;
}
var Companion_instance_26;
function Companion_getInstance_26() {
  return Companion_instance_26;
}
function Scheme_Light_getInstance() {
  static_init_8();
  return Scheme_Light_instance;
}
function Scheme_Dark_getInstance() {
  static_init_8();
  return Scheme_Dark_instance;
}
function composited($this, fills, old) {
  var destination = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
  var _iterator__ex2g4s = fills.iterator_jk1svi_k$();
  while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
    var element = _iterator__ex2g4s.next_20eer_k$();
    var destination_0 = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(old, 10));
    var _iterator__ex2g4s_0 = old.iterator_jk1svi_k$();
    while (_iterator__ex2g4s_0.hasNext_bitz1p_k$()) {
      var item = _iterator__ex2g4s_0.next_20eer_k$();
      var tmp$ret$5 = element.over_rxx5dy_k$(item);
      destination_0.add_utx5q5_k$(tmp$ret$5);
    }
    var list = destination_0;
    addAll(destination, list);
  }
  return thinned($this, destination);
}
function thinned($this, $receiver) {
  var tmp;
  if ($receiver.get_size_woubt6_k$() <= 9) {
    tmp = $receiver;
  } else {
    var tmp_0 = Backdrop$thinned$lambda;
    var tmp$ret$1 = new sam$kotlin_Comparator$0_1(tmp_0);
    var all = sortedWith($receiver, tmp$ret$1);
    var list = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(9);
    var inductionVariable = 0;
    if (inductionVariable < 9)
      do {
        var index = inductionVariable;
        inductionVariable = inductionVariable + 1 | 0;
        var tmp$ret$8 = all.get_c1px32_k$(imul_0(index, get_lastIndex_0(all)) / 8 | 0);
        list.add_utx5q5_k$(tmp$ret$8);
      }
       while (inductionVariable < 9);
    tmp = list;
  }
  return tmp;
}
function Backdrop$thinned$lambda(a, b) {
  var tmp = a.luminance_1;
  var tmp$ret$2 = b.luminance_1;
  return compareValues(tmp, tmp$ret$2);
}
function strongerThan(_this__u8e3s4, own, alpha, ratio) {
  var tmp;
  var tmp$ret$0;
  $l$block: {
    var tmp_0;
    if (isInterface(_this__u8e3s4, Collection)) {
      tmp_0 = _this__u8e3s4.isEmpty_y1axqb_k$();
    } else {
      tmp_0 = false;
    }
    if (tmp_0) {
      tmp$ret$0 = 0;
      break $l$block;
    }
    var count = 0;
    var _iterator__ex2g4s = _this__u8e3s4.iterator_jk1svi_k$();
    while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
      var element = _iterator__ex2g4s.next_20eer_k$();
      if (!element.shows_dxrqru_k$(own.faded_i2m1pa_k$(alpha), ratio)) {
        count = count + 1 | 0;
        checkCountOverflow(count);
      }
    }
    tmp$ret$0 = count;
  }
  if (imul_0(4, tmp$ret$0) <= _this__u8e3s4.get_size_woubt6_k$()) {
    tmp = null;
  } else {
    var destination = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
    var _iterator__ex2g4s_0 = _this__u8e3s4.iterator_jk1svi_k$();
    while (_iterator__ex2g4s_0.hasNext_bitz1p_k$()) {
      var element_0 = _iterator__ex2g4s_0.next_20eer_k$();
      var tmp0_elvis_lhs = element_0.grounds_1;
      var tmp$ret$5 = tmp0_elvis_lhs == null ? emptyList() : tmp0_elvis_lhs;
      var list = plus_0(tmp$ret$5, element_0.partialLayers_1);
      addAll(destination, list);
    }
    tmp = legible(own, alpha, distinct(destination), ratio);
  }
  return tmp;
}
function extremes(grounds) {
  return Companion_getInstance_25().White_1.leastRatioOn_j9hwyh_k$(grounds) > Companion_getInstance_25().Black_1.leastRatioOn_j9hwyh_k$(grounds) ? to(Companion_getInstance_25().White_1, Companion_getInstance_25().Black_1) : to(Companion_getInstance_25().Black_1, Companion_getInstance_25().White_1);
}
function legible(top, alpha, grounds, ratio) {
  var tmp$ret$0;
  $l$block_0: {
    var iterator = grounds.iterator_jk1svi_k$();
    if (!iterator.hasNext_bitz1p_k$()) {
      tmp$ret$0 = null;
      break $l$block_0;
    }
    var minElem = iterator.next_20eer_k$();
    if (!iterator.hasNext_bitz1p_k$()) {
      tmp$ret$0 = minElem;
      break $l$block_0;
    }
    var it = minElem;
    var minValue = top.over_rxx5dy_k$(it).ratioTo_2pdqic_k$(it);
    do {
      var e = iterator.next_20eer_k$();
      var v = top.over_rxx5dy_k$(e).ratioTo_2pdqic_k$(e);
      if (compareTo(minValue, v) > 0) {
        minElem = e;
        minValue = v;
      }
    }
     while (iterator.hasNext_bitz1p_k$());
    tmp$ret$0 = minElem;
  }
  var tmp0_elvis_lhs = tmp$ret$0;
  var tmp;
  if (tmp0_elvis_lhs == null) {
    return top;
  } else {
    tmp = tmp0_elvis_lhs;
  }
  var worst = tmp;
  var from = top.over_rxx5dy_k$(worst);
  var _destruct__k2r9zo = extremes(grounds);
  var best = _destruct__k2r9zo.component1_7eebsc_k$();
  var other = _destruct__k2r9zo.component2_7eebsb_k$();
  var swaps = from.ratioTo_2pdqic_k$(worst) >= 1.15 && !(from.luminance_1 > worst.luminance_1 === best.luminance_1 > worst.luminance_1);
  var _destruct__k2r9zo_0 = swaps ? to(other, best) : to(best, other);
  var near = _destruct__k2r9zo_0.component1_7eebsc_k$();
  var far = _destruct__k2r9zo_0.component2_7eebsb_k$();
  var tmp0 = legible$steps(from, near);
  var tmp$ret$3;
  $l$block_1: {
    var _iterator__ex2g4s = tmp0.iterator_jk1svi_k$();
    while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
      var element = _iterator__ex2g4s.next_20eer_k$();
      if (legible$seen(alpha, grounds, element) >= ratio) {
        tmp$ret$3 = element;
        break $l$block_1;
      }
    }
    tmp$ret$3 = null;
  }
  var tmp1_safe_receiver = tmp$ret$3;
  if (tmp1_safe_receiver == null)
    null;
  else {
    return tmp1_safe_receiver;
  }
  var tmp_0;
  if (!near.equals(Companion_getInstance_25().White_1)) {
    tmp_0 = Math.max(ratio, 3.0);
  } else {
    var tmp0_0 = listOf_0([4.5, 3.0]);
    var tmp$ret$8;
    $l$block_2: {
      var _iterator__ex2g4s_0 = tmp0_0.iterator_jk1svi_k$();
      while (_iterator__ex2g4s_0.hasNext_bitz1p_k$()) {
        var element_0 = _iterator__ex2g4s_0.next_20eer_k$();
        if (element_0 < ratio) {
          tmp$ret$8 = element_0;
          break $l$block_2;
        }
      }
      tmp$ret$8 = null;
    }
    var tmp2_elvis_lhs = tmp$ret$8;
    tmp_0 = tmp2_elvis_lhs == null ? 2.0 : tmp2_elvis_lhs;
  }
  var enough = tmp_0;
  if (near.leastRatioOn_j9hwyh_k$(grounds) >= enough)
    return near;
  var tmp0_1 = legible$steps(worst, far);
  var tmp$ret$10;
  $l$block_3: {
    var _iterator__ex2g4s_1 = tmp0_1.iterator_jk1svi_k$();
    while (_iterator__ex2g4s_1.hasNext_bitz1p_k$()) {
      var element_1 = _iterator__ex2g4s_1.next_20eer_k$();
      var tmp_1 = legible$seen(alpha, grounds, element_1);
      if (tmp_1 >= Math.max(ratio, 4.5)) {
        tmp$ret$10 = element_1;
        break $l$block_3;
      }
    }
    tmp$ret$10 = null;
  }
  var tmp3_elvis_lhs = tmp$ret$10;
  var tmp_2;
  if (tmp3_elvis_lhs == null) {
    var tmp0_2 = plus_0(listOf_0([near, far]), legible$steps(worst, far));
    var tmp$ret$13;
    $l$block_4: {
      var iterator_0 = tmp0_2.iterator_jk1svi_k$();
      if (!iterator_0.hasNext_bitz1p_k$())
        throw NoSuchElementException.new_kotlin_NoSuchElementException_wy3d4q_k$();
      var maxElem = iterator_0.next_20eer_k$();
      if (!iterator_0.hasNext_bitz1p_k$()) {
        tmp$ret$13 = maxElem;
        break $l$block_4;
      }
      var p0 = maxElem;
      var maxValue = legible$seen(alpha, grounds, p0);
      do {
        var e_0 = iterator_0.next_20eer_k$();
        var v_0 = legible$seen(alpha, grounds, e_0);
        if (compareTo(maxValue, v_0) < 0) {
          maxElem = e_0;
          maxValue = v_0;
        }
      }
       while (iterator_0.hasNext_bitz1p_k$());
      tmp$ret$13 = maxElem;
    }
    tmp_2 = tmp$ret$13;
  } else {
    tmp_2 = tmp3_elvis_lhs;
  }
  return tmp_2;
}
function separatedFills(fills, behind) {
  var end = behind.luminance_1 > 0.18 ? Companion_getInstance_25().Black_1 : Companion_getInstance_25().White_1;
  var stronger = LinkedHashMap.new_kotlin_collections_LinkedHashMap_ga0any_k$();
  var last = behind;
  var limit = 1.15;
  var tmp = separatedFills$lambda(behind);
  var tmp$ret$2 = new sam$kotlin_Comparator$0_2(tmp);
  var _iterator__ex2g4s = sortedWith(fills, tmp$ret$2).iterator_jk1svi_k$();
  while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
    var fill = _iterator__ex2g4s.next_20eer_k$();
    var color = fill;
    if (fill.distanceTo_v7rnre_k$(last) < 0.02 && !last.equals(behind)) {
      color = last;
    } else if (fill.distanceTo_v7rnre_k$(last) < 0.15) {
      var step = 0.0;
      $l$loop: while (true) {
        var tmp_0;
        var tmp_1;
        if (color.ratioTo_2pdqic_k$(last) < limit) {
          tmp_1 = true;
        } else {
          var tmp_2;
          if (!last.equals(behind)) {
            var x = color.luminance_1 - end.luminance_1;
            var tmp_3 = Math.abs(x);
            var x_0 = last.luminance_1 - end.luminance_1;
            tmp_2 = tmp_3 > Math.abs(x_0);
          } else {
            tmp_2 = false;
          }
          tmp_1 = tmp_2;
        }
        if (tmp_1) {
          tmp_0 = step < 1;
        } else {
          tmp_0 = false;
        }
        if (!tmp_0) {
          break $l$loop;
        }
        step = step + 0.02;
        color = fill.mixedWith_wpk6sf_k$(end, step);
      }
    }
    if (!color.equals(fill)) {
      var value = color;
      stronger.put_4fpzoq_k$(fill, value);
    }
    last = color;
    limit = 1.25;
  }
  return stronger;
}
function legible$seen($alpha, $grounds, ink) {
  return ink.faded_i2m1pa_k$($alpha).leastRatioOn_j9hwyh_k$($grounds);
}
function legible$steps(from, to) {
  var this_0 = numberRangeToNumber(1, 20);
  var destination = ArrayList.new_kotlin_collections_ArrayList_tdd6ob_k$(collectionSizeOrDefault(this_0, 10));
  var inductionVariable = this_0.first_1;
  var last = this_0.last_1;
  if (inductionVariable <= last)
    do {
      var item = inductionVariable;
      inductionVariable = inductionVariable + 1 | 0;
      var it = item;
      var tmp$ret$2 = Companion_getInstance_25().ofArgb_tr0i8b_k$(from.mixedWith_wpk6sf_k$(to, it / 20.0).get_argb_woj09h_k$());
      destination.add_utx5q5_k$(tmp$ret$2);
    }
     while (!(item === last));
  return destination;
}
function separatedFills$lambda($behind) {
  return (a, b) => {
    var tmp = a.ratioTo_2pdqic_k$($behind);
    var tmp$ret$2 = b.ratioTo_2pdqic_k$($behind);
    return compareValues(tmp, tmp$ret$2);
  };
}
var Companion_instance_27;
function Companion_getInstance_27() {
  if (Companion_instance_27 === VOID)
    new Companion_27();
  return Companion_instance_27;
}
function of$at(fields, key, side) {
  var tmp0_safe_receiver = get_array(fields.get_wei43m_k$(key));
  return get_length(tmp0_safe_receiver == null ? null : getOrNull_1(tmp0_safe_receiver, side));
}
var Companion_instance_28;
function Companion_getInstance_28() {
  return Companion_instance_28;
}
function get_paint(_this__u8e3s4) {
  return new Plain(_this__u8e3s4);
}
var Concentric_instance;
function Concentric_getInstance() {
  return Concentric_instance;
}
var Companion_instance_29;
function Companion_getInstance_29() {
  if (Companion_instance_29 === VOID)
    new Companion_29();
  return Companion_instance_29;
}
var static_init_called_9;
function static_init_9() {
  if (static_init_called_9)
    return Unit_instance;
  static_init_called_9 = true;
  Cap_Butt_instance = new Cap('Butt', 0);
  Cap_Round_instance = new Cap('Round', 1);
  Cap_Square_instance = new Cap('Square', 2);
}
var Cap_Butt_instance;
var Cap_Round_instance;
var Cap_Square_instance;
function values_3() {
  static_init_9();
  return [Cap_Butt_getInstance(), Cap_Round_getInstance(), Cap_Square_getInstance()];
}
function get_entries_3() {
  static_init_9();
  if ($ENTRIES_3 == null)
    $ENTRIES_3 = enumEntries(values_3());
  return $ENTRIES_3;
}
var $ENTRIES_3;
var Companion_instance_30;
function Companion_getInstance_30() {
  return Companion_instance_30;
}
function Cap_Butt_getInstance() {
  static_init_9();
  return Cap_Butt_instance;
}
function Cap_Round_getInstance() {
  static_init_9();
  return Cap_Round_instance;
}
function Cap_Square_getInstance() {
  static_init_9();
  return Cap_Square_instance;
}
function pathSteps(steps) {
  var tmp0_elvis_lhs = get_array(steps);
  var tmp$ret$0 = tmp0_elvis_lhs == null ? emptyList() : tmp0_elvis_lhs;
  var tmp0 = take(tmp$ret$0, 200);
  var destination = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
  var _iterator__ex2g4s = tmp0.iterator_jk1svi_k$();
  while (_iterator__ex2g4s.hasNext_bitz1p_k$()) {
    var element = _iterator__ex2g4s.next_20eer_k$();
    var tmp$ret$5;
    $l$block: {
      var tmp0_elvis_lhs_0 = get_array(element);
      var tmp;
      if (tmp0_elvis_lhs_0 == null) {
        tmp$ret$5 = null;
        break $l$block;
      } else {
        tmp = tmp0_elvis_lhs_0;
      }
      var parts = tmp;
      var tmp0_0 = take(drop(parts, 1), 6);
      var destination_0 = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
      var _iterator__ex2g4s_0 = tmp0_0.iterator_jk1svi_k$();
      while (_iterator__ex2g4s_0.hasNext_bitz1p_k$()) {
        var element_0 = _iterator__ex2g4s_0.next_20eer_k$();
        var tmp0_safe_receiver = get_length(element_0);
        if (tmp0_safe_receiver == null)
          null;
        else {
          destination_0.add_utx5q5_k$(tmp0_safe_receiver);
        }
      }
      var at = destination_0;
      var tmp1_subject = to(get_string(firstOrNull(parts)), at.get_size_woubt6_k$());
      tmp$ret$5 = tmp1_subject.equals(to('M', 2)) ? new Move(at.get_c1px32_k$(0), at.get_c1px32_k$(1)) : tmp1_subject.equals(to('L', 2)) ? new Line(at.get_c1px32_k$(0), at.get_c1px32_k$(1)) : tmp1_subject.equals(to('Q', 4)) ? new Quad(at.get_c1px32_k$(0), at.get_c1px32_k$(1), at.get_c1px32_k$(2), at.get_c1px32_k$(3)) : tmp1_subject.equals(to('C', 6)) ? new Cubic(at.get_c1px32_k$(0), at.get_c1px32_k$(1), at.get_c1px32_k$(2), at.get_c1px32_k$(3), at.get_c1px32_k$(4), at.get_c1px32_k$(5)) : tmp1_subject.equals(to('A', 6)) ? new Arc(at.get_c1px32_k$(0), at.get_c1px32_k$(1), coerceAtLeast_0(at.get_c1px32_k$(2), 0.0), coerceAtLeast_0(at.get_c1px32_k$(3), 0.0), at.get_c1px32_k$(4) % 360, coerceIn(at.get_c1px32_k$(5), -360.0, 360.0)) : tmp1_subject.equals(to('Z', 0)) ? Close_instance : null;
    }
    var tmp0_safe_receiver_0 = tmp$ret$5;
    if (tmp0_safe_receiver_0 == null)
      null;
    else {
      destination.add_utx5q5_k$(tmp0_safe_receiver_0);
    }
  }
  var yielding = false;
  var list = ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$();
  var _iterator__ex2g4s_1 = destination.iterator_jk1svi_k$();
  while (_iterator__ex2g4s_1.hasNext_bitz1p_k$()) {
    var item = _iterator__ex2g4s_1.next_20eer_k$();
    if (yielding) {
      list.add_utx5q5_k$(item);
    } else {
      if (!equals(item, Close_instance)) {
        list.add_utx5q5_k$(item);
        yielding = true;
      }
    }
  }
  var tmp_0;
  var first = firstOrNull(list);
  var tmp_1;
  if (first instanceof Move) {
    tmp_1 = true;
  } else {
    tmp_1 = first instanceof Arc;
  }
  if (tmp_1) {
    tmp_0 = list;
  } else {
    tmp_0 = plus_0(listOf(new Move(0.0, 0.0)), list);
  }
  return tmp_0;
}
function bounded(_this__u8e3s4, most) {
  most = most === VOID ? 2000 : most;
  var tmp0 = take_0(_this__u8e3s4, most);
  var tmp$ret$0;
  $l$block: {
    var inductionVariable = get_lastIndex_1(tmp0);
    if (0 <= inductionVariable)
      do {
        var index = inductionVariable;
        inductionVariable = inductionVariable + -1 | 0;
        var p0 = charCodeAt(tmp0, index);
        if (!isHighSurrogate(p0)) {
          tmp$ret$0 = substring(tmp0, 0, index + 1 | 0);
          break $l$block;
        }
      }
       while (0 <= inductionVariable);
    tmp$ret$0 = '';
  }
  return tmp$ret$0;
}
function get_number(_this__u8e3s4) {
  var tmp0_safe_receiver = _this__u8e3s4 instanceof JsonPrimitive ? _this__u8e3s4 : null;
  var tmp;
  if (tmp0_safe_receiver == null) {
    tmp = null;
  } else {
    var tmp_0;
    if (!tmp0_safe_receiver.get_isString_zep7bw_k$()) {
      tmp_0 = tmp0_safe_receiver;
    } else {
      tmp_0 = null;
    }
    tmp = tmp_0;
  }
  var tmp1_safe_receiver = tmp;
  var tmp2_safe_receiver = tmp1_safe_receiver == null ? null : tmp1_safe_receiver.get_content_h02jrk_k$();
  var tmp3_safe_receiver = tmp2_safe_receiver == null ? null : toDoubleOrNull(tmp2_safe_receiver);
  var tmp_1;
  if (tmp3_safe_receiver == null) {
    tmp_1 = null;
  } else {
    var tmp_2;
    if (isFinite_0(tmp3_safe_receiver)) {
      tmp_2 = tmp3_safe_receiver;
    } else {
      tmp_2 = null;
    }
    tmp_1 = tmp_2;
  }
  return tmp_1;
}
function get_finite(_this__u8e3s4) {
  var tmp0_safe_receiver = _this__u8e3s4 instanceof JsonPrimitive ? _this__u8e3s4 : null;
  var tmp1_safe_receiver = tmp0_safe_receiver == null ? null : tmp0_safe_receiver.get_content_h02jrk_k$();
  var tmp2_safe_receiver = tmp1_safe_receiver == null ? null : toDoubleOrNull(tmp1_safe_receiver);
  var tmp;
  if (tmp2_safe_receiver == null) {
    tmp = null;
  } else {
    var tmp_0;
    if (isFinite_0(tmp2_safe_receiver)) {
      tmp_0 = tmp2_safe_receiver;
    } else {
      tmp_0 = null;
    }
    tmp = tmp_0;
  }
  return tmp;
}
function get_length(_this__u8e3s4) {
  var tmp0_safe_receiver = get_finite(_this__u8e3s4);
  var tmp1_safe_receiver = tmp0_safe_receiver == null ? null : coerceIn_3(tmp0_safe_receiver, -20000.0, 20000.0);
  return tmp1_safe_receiver == null ? null : tmp1_safe_receiver;
}
function get_int(_this__u8e3s4) {
  var tmp0_safe_receiver = get_finite(_this__u8e3s4);
  var tmp;
  if (tmp0_safe_receiver == null) {
    tmp = null;
  } else {
    var tmp_0;
    if (Math.abs(tmp0_safe_receiver) < 1.0E9) {
      tmp_0 = tmp0_safe_receiver;
    } else {
      tmp_0 = null;
    }
    tmp = tmp_0;
  }
  var tmp1_safe_receiver = tmp;
  return tmp1_safe_receiver == null ? null : numberToInt(tmp1_safe_receiver);
}
function get_unitInterval(_this__u8e3s4) {
  var tmp0_safe_receiver = get_finite(_this__u8e3s4);
  return tmp0_safe_receiver == null ? null : coerceIn_3(tmp0_safe_receiver, 0.0, 1.0);
}
function get_string(_this__u8e3s4) {
  var tmp0_safe_receiver = _this__u8e3s4 instanceof JsonPrimitive ? _this__u8e3s4 : null;
  var tmp;
  if (tmp0_safe_receiver == null) {
    tmp = null;
  } else {
    var tmp_0;
    if (tmp0_safe_receiver.get_isString_zep7bw_k$() || !(tmp0_safe_receiver.get_content_h02jrk_k$() === 'null')) {
      tmp_0 = tmp0_safe_receiver;
    } else {
      tmp_0 = null;
    }
    tmp = tmp_0;
  }
  var tmp1_safe_receiver = tmp;
  return tmp1_safe_receiver == null ? null : tmp1_safe_receiver.get_content_h02jrk_k$();
}
function get_bool(_this__u8e3s4) {
  var tmp0_safe_receiver = _this__u8e3s4 instanceof JsonPrimitive ? _this__u8e3s4 : null;
  var tmp;
  if (tmp0_safe_receiver == null) {
    tmp = null;
  } else {
    var tmp_0;
    if (!tmp0_safe_receiver.get_isString_zep7bw_k$()) {
      tmp_0 = tmp0_safe_receiver;
    } else {
      tmp_0 = null;
    }
    tmp = tmp_0;
  }
  var tmp1_safe_receiver = tmp;
  return tmp1_safe_receiver == null ? null : get_booleanOrNull(tmp1_safe_receiver);
}
function get_array(_this__u8e3s4) {
  return _this__u8e3s4 instanceof JsonArray ? _this__u8e3s4 : null;
}
function get_fields(_this__u8e3s4) {
  return _this__u8e3s4 instanceof JsonObject ? _this__u8e3s4 : null;
}
function get_epochMillis(_this__u8e3s4) {
  var tmp0_elvis_lhs = _this__u8e3s4 instanceof JsonPrimitive ? _this__u8e3s4 : null;
  var tmp;
  if (tmp0_elvis_lhs == null) {
    return null;
  } else {
    tmp = tmp0_elvis_lhs;
  }
  var primitive = tmp;
  var tmp_0;
  if (primitive.get_isString_zep7bw_k$()) {
    var tmp1_safe_receiver = Companion_getInstance_11().parseOrNull_96pug0_k$(primitive.get_content_h02jrk_k$());
    var tmp2_safe_receiver = tmp1_safe_receiver == null ? null : tmp1_safe_receiver.toEpochMilliseconds_82cfls_k$();
    tmp_0 = tmp2_safe_receiver == null ? null : toNumber(tmp2_safe_receiver);
  } else {
    tmp_0 = get_number(_this__u8e3s4);
  }
  var millis = tmp_0;
  var tmp_1;
  if (millis == null) {
    tmp_1 = null;
  } else {
    var tmp_2;
    if (Math.abs(millis) <= 8.64E15) {
      tmp_2 = millis;
    } else {
      tmp_2 = null;
    }
    tmp_1 = tmp_2;
  }
  var tmp4_safe_receiver = tmp_1;
  return tmp4_safe_receiver == null ? null : numberToLong(tmp4_safe_receiver);
}
function length_0(_this__u8e3s4, key) {
  return get_length(_this__u8e3s4.get_wei43m_k$(key));
}
function isOn(_this__u8e3s4, key) {
  return get_bool(_this__u8e3s4.get_wei43m_k$(key)) === true;
}
function named_1(_this__u8e3s4, key, names) {
  var tmp0_safe_receiver = get_string(_this__u8e3s4.get_wei43m_k$(key));
  var tmp;
  if (tmp0_safe_receiver == null) {
    tmp = null;
  } else {
    tmp = names.get_wei43m_k$(tmp0_safe_receiver);
  }
  return tmp;
}
var Companion_instance_31;
function Companion_getInstance_31() {
  if (Companion_instance_31 === VOID)
    new Companion_31();
  return Companion_instance_31;
}
var Companion_instance_32;
function Companion_getInstance_32() {
  return Companion_instance_32;
}
var BARE_VALUE;
function text_1(_this__u8e3s4) {
  _init_properties_Json_kt__5095e0();
  var tmp0_safe_receiver = _this__u8e3s4 instanceof JsonPrimitive ? _this__u8e3s4 : null;
  var tmp;
  if (tmp0_safe_receiver == null) {
    tmp = null;
  } else {
    var tmp_0;
    if (tmp0_safe_receiver.get_isString_zep7bw_k$()) {
      tmp_0 = tmp0_safe_receiver;
    } else {
      tmp_0 = null;
    }
    tmp = tmp_0;
  }
  var tmp1_safe_receiver = tmp;
  return tmp1_safe_receiver == null ? null : tmp1_safe_receiver.get_content_h02jrk_k$();
}
var properties_initialized_Json_kt_iojru2;
function _init_properties_Json_kt__5095e0() {
  if (!properties_initialized_Json_kt_iojru2) {
    properties_initialized_Json_kt_iojru2 = true;
    BARE_VALUE = Regex.new_kotlin_text_Regex_acuq4a_k$('true|false|null|-?(0|[1-9][0-9]*)(\\.[0-9]+)?([eE][+-]?[0-9]+)?');
  }
}
var static_init_called_10;
function static_init_10() {
  if (static_init_called_10)
    return Unit_instance;
  static_init_called_10 = true;
  WidgetSize_Small_instance = new WidgetSize('Small', 0, 'small', 179.0, 204.0);
  WidgetSize_Wide_instance = new WidgetSize('Wide', 1, 'wide', 374.0, 204.0);
  WidgetSize_Tall_instance = new WidgetSize('Tall', 2, 'tall', 179.0, 419.0);
  WidgetSize_Large_instance = new WidgetSize('Large', 3, 'large', 374.0, 419.0);
  if (Companion_instance_33 === VOID) {
    Companion_instance_0;
    new Companion_33();
  }
}
var WidgetSize_Small_instance;
var WidgetSize_Wide_instance;
var WidgetSize_Tall_instance;
var WidgetSize_Large_instance;
var Companion_instance_33;
function Companion_getInstance_33() {
  return Companion_instance_33;
}
var Companion_instance_34;
function Companion_getInstance_34() {
  return Companion_instance_34;
}
function WidgetSize_Small_getInstance() {
  static_init_10();
  return WidgetSize_Small_instance;
}
function WidgetSize_Wide_getInstance() {
  static_init_10();
  return WidgetSize_Wide_instance;
}
function WidgetSize_Tall_getInstance() {
  static_init_10();
  return WidgetSize_Tall_instance;
}
function WidgetSize_Large_getInstance() {
  static_init_10();
  return WidgetSize_Large_instance;
}
var Companion_instance_35;
function Companion_getInstance_35() {
  if (Companion_instance_35 === VOID)
    new Companion_35();
  return Companion_instance_35;
}
function WidgetNode$_get_paints_$lambda_41dmbb(it) {
  return it.type_1 === 'Painting';
}
initMetadataForInterface(CharSequence, 'CharSequence');
initMetadataForInterface(Comparable, 'Comparable');
initMetadataForClass(Number_0, 'Number');
initMetadataForClass(asSequence$$inlined$Sequence$1);
initMetadataForCompanion(Companion);
initMetadataForClass(Char, 'Char', VOID, VOID, [Comparable]);
initMetadataForInterface(Collection, 'Collection');
initMetadataForInterface(KtSet, 'Set', VOID, VOID, [Collection]);
initMetadataForInterface(KtList, 'List', VOID, VOID, [Collection]);
initMetadataForInterface(Entry, 'Entry');
initMetadataForInterface(KtMap, 'Map');
initMetadataForInterface(MutableIterable, 'MutableIterable');
initMetadataForCompanion(Companion_0);
initMetadataForClass(Enum, 'Enum', VOID, VOID, [Comparable]);
initMetadataForCompanion(Companion_1);
initMetadataForClass(Long, 'Long', VOID, VOID, [Comparable]);
initMetadataForInterface(FunctionAdapter, 'FunctionAdapter');
initMetadataForObject(StringCompanionObject, 'StringCompanionObject');
initMetadataForInterface(Comparator, 'Comparator');
initMetadataForObject(Unit, 'Unit');
initMetadataForClass(AbstractCollection, 'AbstractCollection', VOID, VOID, [Collection]);
initMetadataForClass(AbstractMutableCollection, 'AbstractMutableCollection', VOID, VOID, [Collection, MutableIterable]);
initMetadataForClass(IteratorImpl, 'IteratorImpl');
initMetadataForClass(ListIteratorImpl, 'ListIteratorImpl');
initMetadataForClass(AbstractMutableList, 'AbstractMutableList', VOID, VOID, [Collection, KtList, MutableIterable]);
initMetadataForInterface(RandomAccess, 'RandomAccess');
initMetadataForClass(SubList, 'SubList', VOID, VOID, [RandomAccess]);
initMetadataForClass(AbstractMap, 'AbstractMap', VOID, VOID, [KtMap]);
initMetadataForClass(AbstractMutableMap, 'AbstractMutableMap', VOID, VOID, [KtMap]);
initMetadataForClass(AbstractMutableSet, 'AbstractMutableSet', VOID, VOID, [Collection, KtSet, MutableIterable]);
initMetadataForCompanion(Companion_2);
initMetadataForClass(ArrayList, 'ArrayList', ArrayList.new_kotlin_collections_ArrayList_ony0vx_k$, VOID, [Collection, KtList, MutableIterable, RandomAccess]);
initMetadataForClass(HashMap, 'HashMap', HashMap.new_kotlin_collections_HashMap_2a5kxx_k$, VOID, [KtMap]);
initMetadataForClass(HashMapKeys, 'HashMapKeys', VOID, VOID, [Collection, KtSet, MutableIterable]);
initMetadataForClass(HashMapValues, 'HashMapValues', VOID, VOID, [Collection, MutableIterable]);
initMetadataForClass(HashMapEntrySetBase, 'HashMapEntrySetBase', VOID, VOID, [Collection, KtSet, MutableIterable]);
initMetadataForClass(HashMapEntrySet, 'HashMapEntrySet');
initMetadataForClass(HashMapKeysDefault$iterator$1);
initMetadataForClass(HashMapKeysDefault, 'HashMapKeysDefault');
initMetadataForClass(HashMapValuesDefault$iterator$1);
initMetadataForClass(HashMapValuesDefault, 'HashMapValuesDefault');
initMetadataForClass(HashSet, 'HashSet', HashSet.new_kotlin_collections_HashSet_ovxcsm_k$, VOID, [Collection, KtSet, MutableIterable]);
initMetadataForCompanion(Companion_3);
initMetadataForClass(Itr, 'Itr');
initMetadataForClass(KeysItr, 'KeysItr');
initMetadataForClass(ValuesItr, 'ValuesItr');
initMetadataForClass(EntriesItr, 'EntriesItr');
initMetadataForClass(EntryRef, 'EntryRef', VOID, VOID, [Entry]);
initMetadataForInterface(InternalMap, 'InternalMap');
protoOf(InternalHashMap).containsAllEntries_m9iqdx_k$ = containsAllEntries;
initMetadataForClass(InternalHashMap, 'InternalHashMap', InternalHashMap.new_kotlin_collections_InternalHashMap_iefrky_k$, VOID, [InternalMap]);
initMetadataForClass(LinkedHashMap, 'LinkedHashMap', LinkedHashMap.new_kotlin_collections_LinkedHashMap_ga0any_k$, VOID, [KtMap]);
initMetadataForClass(LinkedHashSet, 'LinkedHashSet', LinkedHashSet.new_kotlin_collections_LinkedHashSet_ahyf7j_k$, VOID, [Collection, KtSet, MutableIterable]);
initMetadataForClass(Exception, 'Exception', Exception.new_kotlin_Exception_f32mds_k$);
initMetadataForClass(RuntimeException, 'RuntimeException', RuntimeException.new_kotlin_RuntimeException_29f9zq_k$);
initMetadataForClass(UnsupportedOperationException, 'UnsupportedOperationException', UnsupportedOperationException.new_kotlin_UnsupportedOperationException_cv3bvm_k$);
initMetadataForClass(IllegalArgumentException, 'IllegalArgumentException', IllegalArgumentException.new_kotlin_IllegalArgumentException_pv5o3f_k$);
initMetadataForClass(NoSuchElementException, 'NoSuchElementException', NoSuchElementException.new_kotlin_NoSuchElementException_wy3d4q_k$);
initMetadataForClass(IndexOutOfBoundsException, 'IndexOutOfBoundsException', IndexOutOfBoundsException.new_kotlin_IndexOutOfBoundsException_cc7xqw_k$);
initMetadataForClass(IllegalStateException, 'IllegalStateException', IllegalStateException.new_kotlin_IllegalStateException_1wtnp1_k$);
initMetadataForClass(ConcurrentModificationException, 'ConcurrentModificationException', ConcurrentModificationException.new_kotlin_ConcurrentModificationException_fy07nh_k$);
initMetadataForClass(ArithmeticException, 'ArithmeticException', ArithmeticException.new_kotlin_ArithmeticException_t7nj4q_k$);
initMetadataForClass(NoWhenBranchMatchedException, 'NoWhenBranchMatchedException', NoWhenBranchMatchedException.new_kotlin_NoWhenBranchMatchedException_9ooqm1_k$);
initMetadataForClass(NullPointerException, 'NullPointerException', NullPointerException.new_kotlin_NullPointerException_q6jd54_k$);
initMetadataForClass(ClassCastException, 'ClassCastException', ClassCastException.new_kotlin_ClassCastException_zhuhe1_k$);
initMetadataForInterface(KClass, 'KClass');
initMetadataForClass(KClassImpl, 'KClassImpl', VOID, VOID, [KClass]);
initMetadataForClass(PrimitiveKClassImpl, 'PrimitiveKClassImpl');
initMetadataForObject(NothingKClassImpl, 'NothingKClassImpl');
initMetadataForClass(SimpleKClassImpl, 'SimpleKClassImpl');
initMetadataForInterface(KProperty1, 'KProperty1');
initMetadataForObject(PrimitiveClasses, 'PrimitiveClasses');
initMetadataForCompanion(Companion_4);
initMetadataForClass(CharCategory, 'CharCategory');
initMetadataForClass(StringBuilder, 'StringBuilder', StringBuilder.new_kotlin_text_StringBuilder_u46mrb_k$, VOID, [CharSequence]);
initMetadataForCompanion(Companion_5);
initMetadataForClass(Regex, 'Regex');
initMetadataForClass(sam$kotlin_Comparator$0, 'sam$kotlin_Comparator$0', VOID, VOID, [Comparator, FunctionAdapter]);
initMetadataForClass(IteratorImpl_0, 'IteratorImpl');
initMetadataForClass(ListIteratorImpl_0, 'ListIteratorImpl');
initMetadataForCompanion(Companion_6);
initMetadataForClass(AbstractList, 'AbstractList', VOID, VOID, [KtList]);
initMetadataForClass(AbstractMap$keys$1$iterator$1);
initMetadataForClass(AbstractMap$values$1$iterator$1);
initMetadataForCompanion(Companion_7);
initMetadataForClass(AbstractSet, 'AbstractSet', VOID, VOID, [KtSet]);
initMetadataForClass(AbstractMap$keys$1);
initMetadataForClass(AbstractMap$values$1);
initMetadataForCompanion(Companion_8);
initMetadataForObject(EmptyList, 'EmptyList', VOID, VOID, [KtList, RandomAccess]);
initMetadataForObject(EmptyIterator, 'EmptyIterator');
initMetadataForClass(IndexedValue, 'IndexedValue');
initMetadataForClass(IndexingIterable, 'IndexingIterable');
initMetadataForClass(IndexingIterator, 'IndexingIterator');
initMetadataForObject(EmptyMap, 'EmptyMap', VOID, VOID, [KtMap]);
initMetadataForClass(IntIterator, 'IntIterator');
initMetadataForClass(ReversedList$listIterator$1);
initMetadataForClass(ReversedList, 'ReversedList');
initMetadataForClass(TakeWhileSequence$iterator$1);
initMetadataForClass(TakeWhileSequence, 'TakeWhileSequence');
initMetadataForObject(EmptySequence, 'EmptySequence');
initMetadataForClass(GeneratorSequence$iterator$1);
initMetadataForClass(GeneratorSequence, 'GeneratorSequence');
initMetadataForObject(EmptySet, 'EmptySet', VOID, VOID, [KtSet]);
initMetadataForClass(EnumEntriesList, 'EnumEntriesList', VOID, VOID, [KtList, RandomAccess]);
initMetadataForCompanion(Companion_9);
initMetadataForClass(IntProgression, 'IntProgression');
initMetadataForClass(IntRange, 'IntRange');
initMetadataForClass(IntProgressionIterator, 'IntProgressionIterator');
initMetadataForCompanion(Companion_10);
initMetadataForInterface(ClosedFloatingPointRange, 'ClosedFloatingPointRange');
initMetadataForClass(ClosedDoubleRange, 'ClosedDoubleRange', VOID, VOID, [ClosedFloatingPointRange]);
initMetadataForCompanion(Companion_11);
initMetadataForClass(Instant, 'Instant', VOID, VOID, [Comparable]);
initMetadataForClass(Success, 'Success');
initMetadataForClass(Failure, 'Failure');
initMetadataForCompanion(Companion_12);
initMetadataForClass(UnboundLocalDateTime, 'UnboundLocalDateTime');
initMetadataForClass(LazyThreadSafetyMode, 'LazyThreadSafetyMode');
initMetadataForClass(UnsafeLazyImpl, 'UnsafeLazyImpl');
initMetadataForObject(UNINITIALIZED_VALUE, 'UNINITIALIZED_VALUE');
initMetadataForClass(Pair, 'Pair');
initMetadataForClass(Triple, 'Triple');
initMetadataForCompanion(Companion_13);
initMetadataForClass(UInt, 'UInt', VOID, VOID, [Comparable]);
initMetadataForInterface(SerialDescriptor, 'SerialDescriptor');
initMetadataForClass(elementDescriptors$1);
initMetadataForClass(elementDescriptors$$inlined$Iterable$1);
initMetadataForClass(SerialKind, 'SerialKind');
initMetadataForClass(StructureKind, 'StructureKind');
initMetadataForObject(CLASS, 'CLASS');
initMetadataForClass(PrimitiveKind, 'PrimitiveKind');
initMetadataForObject(STRING, 'STRING');
protoOf(PluginGeneratedSerialDescriptor).get_isInline_usk17w_k$ = get_isInline;
initMetadataForClass(PluginGeneratedSerialDescriptor, 'PluginGeneratedSerialDescriptor', VOID, VOID, [SerialDescriptor]);
initMetadataForClass(InlineClassDescriptor, 'InlineClassDescriptor');
initMetadataForInterface(GeneratedSerializer, 'GeneratedSerializer');
protoOf(InlinePrimitiveDescriptor$1).typeParametersSerializers_fr94fx_k$ = typeParametersSerializers;
initMetadataForClass(InlinePrimitiveDescriptor$1, VOID, VOID, VOID, [GeneratedSerializer]);
initMetadataForObject(StringSerializer, 'StringSerializer');
protoOf(PrimitiveSerialDescriptor).get_isInline_usk17w_k$ = get_isInline;
initMetadataForClass(PrimitiveSerialDescriptor, 'PrimitiveSerialDescriptor', VOID, VOID, [SerialDescriptor]);
initMetadataForClass(SerializableWith, 'SerializableWith', VOID, VOID, VOID, VOID, 0);
initMetadataForCompanion(Companion_14);
initMetadataForClass(JsonElement, 'JsonElement');
initMetadataForClass(JsonPrimitive, 'JsonPrimitive');
initMetadataForObject(JsonNull, 'JsonNull');
initMetadataForCompanion(Companion_15);
initMetadataForCompanion(Companion_16);
initMetadataForClass(JsonArray, 'JsonArray', VOID, VOID, [KtList]);
initMetadataForCompanion(Companion_17);
initMetadataForClass(JsonObject, 'JsonObject', VOID, VOID, [KtMap]);
initMetadataForClass(JsonLiteral, 'JsonLiteral');
initMetadataForClass(Run, 'Run');
initMetadataForClass(Action, 'Action');
initMetadataForClass(Words, 'Words');
initMetadataForClass(Watch, 'Watch', Watch);
initMetadataForInterface(TextMeasurer, 'TextMeasurer');
initMetadataForClass(sam$com_anthropic_claude_madewidget_bitmaprenderer_layout_TextMeasurer$0, 'sam$com_anthropic_claude_madewidget_bitmaprenderer_layout_TextMeasurer$0', VOID, VOID, [TextMeasurer, FunctionAdapter]);
initMetadataForClass(Box, 'Box');
initMetadataForClass(Act, 'Act');
initMetadataForClass(Link, 'Link');
initMetadataForObject(Notice, 'Notice');
initMetadataForObject(Page, 'Page');
initMetadataForObject(Unavailable, 'Unavailable');
initMetadataForClass(TapRole, 'TapRole');
initMetadataForClass(TapArea, 'TapArea');
initMetadataForClass(Face, 'Face');
initMetadataForClass(Align, 'Align');
initMetadataForClass(LiveTimer, 'LiveTimer');
initMetadataForClass(Room, 'Room');
initMetadataForClass(ListStyle, 'ListStyle');
initMetadataForClass(PaintSettings, 'PaintSettings');
initMetadataForClass(PaintRequest, 'PaintRequest');
initMetadataForClass(Plot, 'Plot');
initMetadataForClass(sam$kotlin_Comparator$0_0, 'sam$kotlin_Comparator$0', VOID, VOID, [Comparator, FunctionAdapter]);
initMetadataForClass(ChartView, 'ChartView');
initMetadataForClass(Point, 'Point');
initMetadataForCompanion(Companion_18);
initMetadataForClass(Affine, 'Affine', Affine);
initMetadataForClass(Solid, 'Solid');
initMetadataForClass(Linear, 'Linear');
initMetadataForClass(Radial, 'Radial');
initMetadataForClass(Sweep, 'Sweep');
initMetadataForClass(Mesh, 'Mesh');
initMetadataForInterface(Outline, 'Outline');
protoOf(Rounded).get_cost_wok8ba_k$ = get_cost;
protoOf(Rounded).inked_stbj9c_k$ = inked;
initMetadataForClass(Rounded, 'Rounded', VOID, VOID, [Outline]);
protoOf(Oval).get_cost_wok8ba_k$ = get_cost;
protoOf(Oval).inked_stbj9c_k$ = inked;
initMetadataForClass(Oval, 'Oval', VOID, VOID, [Outline]);
protoOf(Drawn).inked_stbj9c_k$ = inked;
initMetadataForClass(Drawn, 'Drawn', VOID, VOID, [Outline]);
initMetadataForInterface(Segment, 'Segment');
protoOf(Move).at_767ocb_k$ = at;
protoOf(Move).get_reach_ixwjey_k$ = get_reach;
initMetadataForClass(Move, 'Move', VOID, VOID, [Segment]);
protoOf(Line).at_767ocb_k$ = at;
protoOf(Line).get_reach_ixwjey_k$ = get_reach;
initMetadataForClass(Line, 'Line', VOID, VOID, [Segment]);
protoOf(Quad).at_767ocb_k$ = at;
protoOf(Quad).get_reach_ixwjey_k$ = get_reach;
initMetadataForClass(Quad, 'Quad', VOID, VOID, [Segment]);
protoOf(Cubic).at_767ocb_k$ = at;
protoOf(Cubic).get_reach_ixwjey_k$ = get_reach;
initMetadataForClass(Cubic, 'Cubic', VOID, VOID, [Segment]);
protoOf(Arc).at_767ocb_k$ = at;
protoOf(Arc).get_reach_ixwjey_k$ = get_reach;
initMetadataForClass(Arc, 'Arc', VOID, VOID, [Segment]);
protoOf(Close).at_767ocb_k$ = at;
protoOf(Close).get_reach_ixwjey_k$ = get_reach;
initMetadataForObject(Close, 'Close', VOID, VOID, [Segment]);
initMetadataForClass(Face_0, 'Face');
initMetadataForClass(Font, 'Font');
initMetadataForClass(Transform, 'Transform');
initMetadataForClass(Clip, 'Clip');
initMetadataForClass(Fade, 'Fade');
initMetadataForClass(Shadow, 'Shadow');
initMetadataForClass(Blur, 'Blur');
initMetadataForClass(Shape, 'Shape');
initMetadataForClass(Text, 'Text');
initMetadataForClass(Icon, 'Icon');
initMetadataForClass(Image, 'Image');
initMetadataForClass(Painting, 'Painting');
initMetadataForClass(Layer, 'Layer');
initMetadataForClass(Said, 'Said');
initMetadataForClass(RowPass, 'RowPass');
initMetadataForClass(ScrollingRows, 'ScrollingRows');
initMetadataForClass(Repair, 'Repair');
initMetadataForClass(Ground, 'Ground');
initMetadataForClass(Mark, 'Mark');
initMetadataForClass(Edge, 'Edge');
initMetadataForClass(Sign, 'Sign');
initMetadataForClass(DrawPass, 'DrawPass');
initMetadataForClass(Viewport, 'Viewport');
initMetadataForCompanion(Companion_19);
initMetadataForClass(Inherited, 'Inherited');
initMetadataForClass(NoticeColors, 'NoticeColors');
initMetadataForClass(LayoutServices, 'LayoutServices');
initMetadataForClass(Modifiers, 'Modifiers');
initMetadataForClass(Pill, 'Pill');
initMetadataForCompanion(Companion_20);
initMetadataForClass(NoticeViews, 'NoticeViews');
initMetadataForClass(Part, 'Part');
initMetadataForCompanion(Companion_21);
initMetadataForClass(Arrangement, 'Arrangement', Arrangement);
initMetadataForClass(ShapedText, 'ShapedText');
initMetadataForClass(Overflow, 'Overflow');
initMetadataForClass(TextLook, 'TextLook');
initMetadataForClass(TextLine, 'TextLine');
initMetadataForClass(TextBlock, 'TextBlock');
initMetadataForClass(Clock, 'Clock');
initMetadataForClass(TextView, 'TextView');
initMetadataForClass(Constraints, 'Constraints', Constraints);
initMetadataForClass(Measured, 'Measured');
initMetadataForClass(Placed, 'Placed');
initMetadataForCompanion(Companion_22);
initMetadataForClass(MeasureBudget, 'MeasureBudget', MeasureBudget);
initMetadataForClass(View, 'View');
initMetadataForClass(ViewBuilder, 'ViewBuilder');
initMetadataForClass(Picture, 'Picture');
initMetadataForClass(Bars, 'Bars');
initMetadataForClass(Line_0, 'Line');
initMetadataForObject(Area, 'Area');
initMetadataForObject(Points, 'Points');
initMetadataForObject(LonePoint, 'LonePoint');
initMetadataForClass(Point_0, 'Point');
initMetadataForClass(Annotation, 'Annotation');
initMetadataForCompanion(Companion_23);
initMetadataForClass(ChartSpec, 'ChartSpec');
initMetadataForObject(Blank, 'Blank');
initMetadataForObject(Empty, 'Empty');
initMetadataForClass(Strength, 'Strength');
initMetadataForClass(Colored, 'Colored');
initMetadataForCompanion(Companion_24);
initMetadataForClass(DotsSpec, 'DotsSpec');
initMetadataForClass(Scheme, 'Scheme');
initMetadataForCompanion(Companion_25);
initMetadataForClass(Rgba, 'Rgba');
initMetadataForInterface(ColorSpec, 'ColorSpec');
protoOf(Fixed).resolved_vh8dcc_k$ = resolved;
protoOf(Fixed).faded_i2m1pa_k$ = faded;
initMetadataForClass(Fixed, 'Fixed', VOID, VOID, [ColorSpec]);
protoOf(LightAndDark).resolved_vh8dcc_k$ = resolved;
protoOf(LightAndDark).faded_i2m1pa_k$ = faded;
initMetadataForClass(LightAndDark, 'LightAndDark', VOID, VOID, [ColorSpec]);
protoOf(Faded).resolved_vh8dcc_k$ = resolved;
protoOf(Faded).faded_i2m1pa_k$ = faded;
initMetadataForClass(Faded, 'Faded', VOID, VOID, [ColorSpec]);
initMetadataForCompanion(Companion_26);
initMetadataForClass(sam$kotlin_Comparator$0_1, 'sam$kotlin_Comparator$0', VOID, VOID, [Comparator, FunctionAdapter]);
initMetadataForClass(Backdrop, 'Backdrop');
initMetadataForClass(ControlFills, 'ControlFills', ControlFills);
initMetadataForClass(sam$kotlin_Comparator$0_2, 'sam$kotlin_Comparator$0', VOID, VOID, [Comparator, FunctionAdapter]);
initMetadataForCompanion(Companion_27);
initMetadataForClass(Alignment, 'Alignment');
initMetadataForClass(Linear_0, 'Linear');
initMetadataForClass(Radial_0, 'Radial');
initMetadataForClass(Sweep_0, 'Sweep');
initMetadataForInterface(PaintSpec, 'PaintSpec');
protoOf(Plain).get_colors_c05661_k$ = get_colors;
initMetadataForClass(Plain, 'Plain', VOID, VOID, [PaintSpec]);
protoOf(Gradient).get_colors_c05661_k$ = get_colors;
initMetadataForClass(Gradient, 'Gradient', VOID, VOID, [PaintSpec]);
protoOf(Mesh_0).get_colors_c05661_k$ = get_colors;
initMetadataForClass(Mesh_0, 'Mesh', VOID, VOID, [PaintSpec]);
initMetadataForCompanion(Companion_28);
initMetadataForClass(Rounded_0, 'Rounded');
initMetadataForObject(Concentric, 'Concentric');
initMetadataForClass(Corner, 'Corner');
initMetadataForCompanion(Companion_29);
initMetadataForClass(Trim, 'Trim');
initMetadataForClass(Cap, 'Cap');
initMetadataForCompanion(Companion_30);
initMetadataForClass(Stroke, 'Stroke');
initMetadataForCompanion(Companion_31);
initMetadataForClass(TextStyle, 'TextStyle', TextStyle);
initMetadataForClass(Shadow_0, 'Shadow');
initMetadataForCompanion(Companion_32);
initMetadataForClass(TimerInterval, 'TimerInterval');
initMetadataForCompanion(Companion_33);
initMetadataForClass(WidgetSize, 'WidgetSize');
initMetadataForClass(LayoutCut, 'LayoutCut');
initMetadataForCompanion(Companion_34);
initMetadataForClass(WidgetCanvas, 'WidgetCanvas');
initMetadataForClass(Act_0, 'Act');
initMetadataForClass(Link_0, 'Link');
initMetadataForCompanion(Companion_35);
initMetadataForClass(WidgetNode, 'WidgetNode');
Companion_instance_0 = new Companion_0();
StringCompanionObject_instance = new StringCompanionObject();
Unit_instance = new Unit();
_stableSortingIsSupported = null;
Companion_instance_3 = new Companion_3();
Companion_instance_4 = new Companion_4();
Companion_instance_6 = new Companion_6();
Companion_instance_7 = new Companion_7();
Companion_instance_8 = new Companion_8();
EmptyIterator_instance = new EmptyIterator();
EmptySequence_instance = new EmptySequence();
Companion_instance_10 = new Companion_10();
Companion_instance_12 = new Companion_12();
UNINITIALIZED_VALUE_instance = new UNINITIALIZED_VALUE();
Companion_instance_14 = new Companion_14();
Companion_instance_15 = new Companion_15();
Companion_instance_16 = new Companion_16();
Companion_instance_17 = new Companion_17();
Notice_instance = new Notice();
Page_instance = new Page();
Unavailable_instance = new Unavailable();
Companion_instance_18 = new Companion_18();
Close_instance = new Close();
Companion_instance_19 = new Companion_19();
Companion_instance_21 = new Companion_21();
Companion_instance_22 = new Companion_22();
Area_instance = new Area();
Points_instance = new Points();
LonePoint_instance = new LonePoint();
Companion_instance_23 = new Companion_23();
Blank_instance = new Blank();
Empty_instance = new Empty();
Companion_instance_24 = new Companion_24();
Companion_instance_26 = new Companion_26();
Companion_instance_28 = new Companion_28();
Concentric_instance = new Concentric();
Companion_instance_30 = new Companion_30();
Companion_instance_32 = new Companion_32();
Companion_instance_33 = new Companion_33();
Companion_instance_34 = new Companion_34();
export {
  readAsTheApp as readAsTheApp,
  layOutAsTheApp as layOutAsTheApp,
};

