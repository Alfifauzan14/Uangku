import React, { useCallback, useEffect, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Feather } from '@expo/vector-icons';
import { useAppTheme } from '../../src/context/ThemeContext';
import {
  createCategory,
  deleteCategory,
  getCategories,
  updateCategory,
} from '../../src/db/repositories/categoryRepo';
import { CATEGORY_COLOR_KEYS } from '../../src/theme/colors';
import { metrics, radii, spacing } from '../../src/theme/spacing';
import { typography } from '../../src/theme/typography';
import type {
  CategoryColorKey,
  CategoryWithCount,
  TransactionType,
} from '../../src/types/models';

const ICON_OPTIONS: Array<keyof typeof Feather.glyphMap> = [
  'tag',
  'coffee',
  'shopping-bag',
  'truck',
  'zap',
  'film',
  'book-open',
  'briefcase',
  'gift',
  'trending-up',
  'home',
  'heart',
];

export default function CategoriesScreen() {
  const { colors, categoryHues, isDark } = useAppTheme();

  const [filterType, setFilterType] = useState<TransactionType>('expense');
  const [categories, setCategories] = useState<CategoryWithCount[]>([]);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [name, setName] = useState<string>('');
  const [colorKey, setColorKey] = useState<CategoryColorKey>('cobalt');
  const [iconName, setIconName] = useState<string>('tag');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [infoMessage, setInfoMessage] = useState<string>('');

  const activePreviewHue = categoryHues[colorKey] ?? categoryHues.cobalt;

  const loadList = useCallback(async (targetType: TransactionType) => {
    try {
      const rows = await getCategories(targetType);
      setCategories(rows);
    } catch {
      setCategories([]);
    }
  }, []);

  useEffect(() => {
    loadList(filterType);
  }, [filterType, loadList]);

  const resetForm = () => {
    setEditingId(null);
    setName('');
    setColorKey(filterType === 'income' ? 'green' : 'cobalt');
    setIconName('tag');
  };

  const handleSaveCategory = async () => {
    setErrorMessage('');
    setInfoMessage('');

    try {
      if (editingId !== null) {
        await updateCategory(editingId, {
          name,
          color_key: colorKey,
          icon_name: iconName,
        });
        setInfoMessage('Kategori berhasil diperbarui.');
      } else {
        await createCategory({
          name,
          type: filterType,
          color_key: colorKey,
          icon_name: iconName,
        });
        setInfoMessage('Kategori baru berhasil ditambahkan.');
      }
      resetForm();
      await loadList(filterType);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Gagal menyimpan kategori.'
      );
    }
  };

  const handleStartEdit = (cat: CategoryWithCount) => {
    setErrorMessage('');
    setInfoMessage('');
    setEditingId(cat.id);
    setName(cat.name);
    setColorKey(cat.color_key);
    setIconName(cat.icon_name);
  };

  const handleDelete = async (cat: CategoryWithCount) => {
    setErrorMessage('');
    setInfoMessage('');
    try {
      await deleteCategory(cat.id);
      if (editingId === cat.id) {
        resetForm();
      }
      setInfoMessage(`Kategori "${cat.name}" berhasil dihapus.`);
      await loadList(filterType);
    } catch (err) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Gagal menghapus kategori.'
      );
    }
  };

  return (
    <ScrollView
      style={[styles.screen, { backgroundColor: colors.ground }]}
      contentContainerStyle={styles.scrollContent}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.contentColumn}>
        <View
          style={[
            styles.typeSegment,
            { backgroundColor: colors.raised, borderColor: colors.border },
          ]}
        >
          <Pressable
            accessibilityRole="button"
            testID="cat-tab-expense"
            onPress={() => {
              setFilterType('expense');
              resetForm();
              setErrorMessage('');
              setInfoMessage('');
            }}
            style={[
              styles.segmentBtn,
              filterType === 'expense' && {
                backgroundColor: isDark ? colors.tabActiveBg : colors.surface,
                borderColor: isDark ? colors.tabActiveBg : colors.border,
                borderWidth: 1,
              },
            ]}
          >
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              style={[
                typography.smallMedium,
                {
                  color:
                    filterType === 'expense'
                      ? isDark
                        ? colors.tabActiveInk
                        : colors.text
                      : colors.muted,
                },
              ]}
            >
              Kategori pengeluaran
            </Text>
          </Pressable>

          <Pressable
            accessibilityRole="button"
            testID="cat-tab-income"
            onPress={() => {
              setFilterType('income');
              resetForm();
              setErrorMessage('');
              setInfoMessage('');
            }}
            style={[
              styles.segmentBtn,
              filterType === 'income' && {
                backgroundColor: isDark ? colors.tabActiveBg : colors.surface,
                borderColor: isDark ? colors.tabActiveBg : colors.border,
                borderWidth: 1,
              },
            ]}
          >
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              style={[
                typography.smallMedium,
                {
                  color:
                    filterType === 'income'
                      ? isDark
                        ? colors.tabActiveInk
                        : colors.text
                      : colors.muted,
                },
              ]}
            >
              Kategori pemasukan
            </Text>
          </Pressable>
        </View>

        {errorMessage ? (
          <View
            testID="category-error-banner"
            style={[
              styles.banner,
              { backgroundColor: colors.dangerPillBg },
            ]}
          >
            <Feather
              name="alert-circle"
              size={16}
              color={colors.dangerPillInk}
            />
            <Text
              style={[
                typography.smallMedium,
                styles.bannerText,
                { color: colors.dangerPillInk },
              ]}
            >
              {errorMessage}
            </Text>
          </View>
        ) : null}

        {infoMessage ? (
          <View
            testID="category-info-banner"
            style={[
              styles.banner,
              { backgroundColor: colors.positivePillBg },
            ]}
          >
            <Feather
              name="check-circle"
              size={16}
              color={colors.positivePillInk}
            />
            <Text
              style={[
                typography.smallMedium,
                styles.bannerText,
                { color: colors.positivePillInk },
              ]}
            >
              {infoMessage}
            </Text>
          </View>
        ) : null}

        <View
          style={[
            styles.formCard,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}
        >
          <Text style={[typography.section, { color: colors.text }]}>
            {editingId !== null ? 'Ubah kategori' : 'Tambah kategori baru'}
          </Text>

          <View style={styles.fieldGroup}>
            <Text style={[typography.smallMedium, { color: colors.text }]}>
              Nama kategori
            </Text>
            <TextInput
              testID="category-name-input"
              value={name}
              onChangeText={setName}
              placeholder="Contoh: Langganan Internet"
              placeholderTextColor={colors.faint}
              maxLength={40}
              style={[
                typography.body,
                styles.textInput,
                {
                  backgroundColor: colors.ground,
                  borderColor: colors.control,
                  color: colors.text,
                },
              ]}
            />
          </View>

          <View style={styles.fieldGroup}>
            <Text style={[typography.smallMedium, { color: colors.text }]}>
              Warna ubin kategori
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.swatchRow}
            >
              {CATEGORY_COLOR_KEYS.map((key) => {
                const hue = categoryHues[key];
                const selected = key === colorKey;
                return (
                  <Pressable
                    key={key}
                    accessibilityRole="button"
                    testID={`color-swatch-${key}`}
                    onPress={() => setColorKey(key)}
                    style={[
                      styles.colorSwatch,
                      {
                        backgroundColor: hue.bg,
                        borderColor: selected ? hue.ink : colors.border,
                        borderWidth: selected ? 2 : 1,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.colorSwatchInner,
                        { backgroundColor: hue.ink },
                      ]}
                    />
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={[typography.smallMedium, { color: colors.text }]}>
              Ikon
            </Text>
            <View style={styles.iconRow}>
              {ICON_OPTIONS.map((ic) => {
                const selected = ic === iconName;
                return (
                  <Pressable
                    key={ic}
                    accessibilityRole="button"
                    testID={`icon-option-${ic}`}
                    onPress={() => setIconName(ic)}
                    style={[
                      styles.iconOption,
                      {
                        backgroundColor: selected
                          ? colors.accentSoft
                          : colors.ground,
                        borderColor: selected ? colors.accent : colors.border,
                      },
                    ]}
                  >
                    <Feather
                      name={ic}
                      size={18}
                      color={selected ? colors.accentInk : colors.text}
                    />
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.previewGroup}>
            <Text style={[typography.meta, { color: colors.muted }]}>
              Pratinjau ubin:
            </Text>
            <View
              style={[
                styles.previewBox,
                {
                  backgroundColor: colors.ground,
                  borderColor: colors.border,
                },
              ]}
            >
              <View
                style={[
                  styles.previewSquircle,
                  { backgroundColor: activePreviewHue.bg },
                ]}
              >
                <Feather
                  name={(iconName as keyof typeof Feather.glyphMap) || 'tag'}
                  size={22}
                  color={activePreviewHue.ink}
                />
              </View>
              <View style={styles.previewInfo}>
                <Text
                  numberOfLines={1}
                  style={[typography.bodyMedium, { color: colors.text }]}
                >
                  {name.trim() || 'Nama kategori'}
                </Text>
                <Text style={[typography.meta, { color: colors.muted }]}>
                  {filterType === 'expense'
                    ? 'Kategori pengeluaran'
                    : 'Kategori pemasukan'}
                </Text>
              </View>
            </View>
          </View>

          <View style={styles.formActionRow}>
            {editingId !== null ? (
              <Pressable
                accessibilityRole="button"
                testID="cancel-edit-category-btn"
                onPress={resetForm}
                style={[
                  styles.secondaryBtn,
                  { borderColor: colors.control },
                ]}
              >
                <Text style={[typography.smallMedium, { color: colors.text }]}>
                  Batal
                </Text>
              </Pressable>
            ) : null}

            <Pressable
              accessibilityRole="button"
              testID="save-category-btn"
              onPress={handleSaveCategory}
              style={[
                styles.primaryBtn,
                { backgroundColor: colors.primary },
              ]}
            >
              <Text
                style={[typography.smallMedium, { color: colors.primaryText }]}
              >
                {editingId !== null ? 'Simpan perubahan' : 'Tambah kategori'}
              </Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.categoryCardsList}>
          {categories.length === 0 ? (
            <View
              testID="empty-categories-view"
              style={[
                styles.emptyCard,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.border,
                },
              ]}
            >
              <View
                style={[
                  styles.emptyIconCircle,
                  { backgroundColor: colors.raised },
                ]}
              >
                <Feather name="folder" size={20} color={colors.muted} />
              </View>
              <Text
                style={[
                  typography.small,
                  styles.emptyText,
                  { color: colors.muted },
                ]}
              >
                Belum ada kategori. Tambahkan kategori pertama Anda di atas.
              </Text>
            </View>
          ) : (
            categories.map((cat) => {
              const hue = categoryHues[cat.color_key] ?? categoryHues.cobalt;
              return (
                <View
                  key={cat.id}
                  testID={`category-row-${cat.id}`}
                  style={[
                    styles.categoryCardItem,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.border,
                      borderWidth: 1,
                    },
                  ]}
                >
                  <View style={[styles.tile, { backgroundColor: hue.bg }]}>
                    <Feather
                      name={
                        (cat.icon_name as keyof typeof Feather.glyphMap) || 'tag'
                      }
                      size={20}
                      color={hue.ink}
                    />
                  </View>

                  <View style={styles.rowInfo}>
                    <Text
                      style={[typography.bodyMedium, { color: colors.text }]}
                    >
                      {cat.name}
                    </Text>
                    <Text style={[typography.meta, { color: colors.muted }]}>
                      {cat.transaction_count} transaksi
                    </Text>
                  </View>

                  <View style={styles.rowActions}>
                    <Pressable
                      accessibilityRole="button"
                      testID={`edit-category-${cat.id}`}
                      onPress={() => handleStartEdit(cat)}
                      style={[
                        styles.iconActionBtn,
                        { backgroundColor: colors.raised },
                      ]}
                    >
                      <Feather name="edit-2" size={16} color={colors.text} />
                    </Pressable>

                    <Pressable
                      accessibilityRole="button"
                      testID={`delete-category-${cat.id}`}
                      onPress={() => handleDelete(cat)}
                      style={[
                        styles.iconActionBtn,
                        { backgroundColor: colors.dangerPillBg },
                      ]}
                    >
                      <Feather
                        name="trash-2"
                        size={16}
                        color={colors.dangerPillInk}
                      />
                    </Pressable>
                  </View>
                </View>
              );
            })
          )}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.space4,
    paddingBottom: spacing.space8,
    alignItems: 'center',
  },
  contentColumn: {
    width: '100%',
    maxWidth: 600,
    gap: spacing.space4,
  },
  typeSegment: {
    flexDirection: 'row',
    borderRadius: radii.pill,
    borderWidth: 1,
    padding: 4,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    minHeight: 44,
    minWidth: 44,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.space2,
    padding: spacing.space3,
    borderRadius: radii.control,
  },
  bannerText: {
    flex: 1,
  },
  formCard: {
    borderWidth: 1,
    borderRadius: radii.card,
    padding: spacing.space5,
    gap: spacing.space4,
  },
  fieldGroup: {
    gap: spacing.space2,
  },
  textInput: {
    borderWidth: 1,
    borderRadius: radii.control,
    paddingHorizontal: spacing.space4,
    paddingVertical: spacing.space3,
    minHeight: metrics.secondaryButtonHeight,
  },
  swatchRow: {
    flexDirection: 'row',
    gap: spacing.space3,
    paddingVertical: spacing.space1,
    paddingRight: spacing.space4,
    alignItems: 'center',
  },
  colorSwatch: {
    width: 44,
    height: 44,
    borderRadius: radii.control,
    alignItems: 'center',
    justifyContent: 'center',
  },
  colorSwatchInner: {
    width: 20,
    height: 20,
    borderRadius: radii.badge,
  },
  iconRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.space2,
  },
  iconOption: {
    width: 44,
    height: 44,
    minWidth: 44,
    minHeight: 44,
    borderRadius: radii.control,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewGroup: {
    gap: spacing.space2,
  },
  previewBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.space3,
    padding: spacing.space3,
    borderRadius: radii.control,
    borderWidth: 1,
  },
  previewSquircle: {
    width: 48,
    height: 48,
    borderRadius: radii.control,
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewInfo: {
    flex: 1,
    gap: 2,
  },
  formActionRow: {
    flexDirection: 'row',
    gap: spacing.space3,
  },
  secondaryBtn: {
    flex: 1,
    minHeight: metrics.secondaryButtonHeight,
    borderRadius: radii.button,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtn: {
    flex: 2,
    minHeight: metrics.secondaryButtonHeight,
    borderRadius: radii.button,
    alignItems: 'center',
    justifyContent: 'center',
  },
  categoryCardsList: {
    gap: spacing.space3,
  },
  categoryCardItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.space3,
    paddingHorizontal: spacing.space4,
    gap: spacing.space3,
    minHeight: metrics.rowHeight,
    borderRadius: radii.cardSubtle,
  },
  tile: {
    width: 48,
    height: 48,
    borderRadius: radii.control,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowInfo: {
    flex: 1,
    gap: 4,
  },
  emptyCard: {
    borderWidth: 1,
    borderRadius: radii.card,
    padding: spacing.space5,
    alignItems: 'center',
    gap: spacing.space3,
  },
  emptyIconCircle: {
    width: 44,
    height: 44,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    textAlign: 'center',
  },
  rowActions: {
    flexDirection: 'row',
    gap: spacing.space2,
  },
  iconActionBtn: {
    width: 44,
    height: 44,
    minWidth: 44,
    minHeight: 44,
    borderRadius: radii.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
